package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.LoginRequest;
import com.loopora.loopora_backend.dto.request.ProfileUpdateRequest;
import com.loopora.loopora_backend.dto.request.RegisterRequest;
import com.loopora.loopora_backend.dto.response.AuthResponse;
import com.loopora.loopora_backend.dto.response.OperationResponse;
import com.loopora.loopora_backend.dto.response.UserProfileResponse;
import com.loopora.loopora_backend.entity.BusinessProfile;
import com.loopora.loopora_backend.entity.EmailVerificationToken;
import com.loopora.loopora_backend.entity.RefreshToken;
import com.loopora.loopora_backend.entity.User;
import com.loopora.loopora_backend.entity.enums.NotificationType;
import com.loopora.loopora_backend.entity.enums.UserRole;
import com.loopora.loopora_backend.entity.enums.VerificationStatus;
import com.loopora.loopora_backend.event.EmailDispatchRequestedEvent;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.EmailNotVerifiedException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.exception.TooManyRequestsException;
import com.loopora.loopora_backend.repository.BusinessProfileRepository;
import com.loopora.loopora_backend.repository.EmailVerificationTokenRepository;
import com.loopora.loopora_backend.repository.RefreshTokenRepository;
import com.loopora.loopora_backend.repository.UserRepository;
import com.loopora.loopora_backend.security.JwtTokenProvider;
import com.loopora.loopora_backend.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final long RESEND_COOLDOWN_SECONDS = 60L;
    private static final int RESEND_MAX_PER_HOUR = 5;

    private final ConcurrentHashMap<String, List<Instant>> resendAttemptsByEmail = new ConcurrentHashMap<>();

    private final UserRepository userRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final EmailVerificationTokenRepository emailVerificationTokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final ApplicationEventPublisher eventPublisher;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    @Value("${app.jwt.refresh-expiration-ms:604800000}")
    private long refreshExpirationMs;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    public AuthService(
            UserRepository userRepository,
            BusinessProfileRepository businessProfileRepository,
            EmailVerificationTokenRepository emailVerificationTokenRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtTokenProvider jwtTokenProvider,
            ApplicationEventPublisher eventPublisher,
            NotificationService notificationService,
            AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.emailVerificationTokenRepository = emailVerificationTokenRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
        this.eventPublisher = eventPublisher;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (req.role() == UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Network Verifier accounts cannot be self-registered through public registration");
        }
        return createAccountInternal(req, true);
    }

    /**
     * Internal privileged helper for seeding or automated integration tests — never bound to a public HTTP route.
     */
    @Transactional
    public AuthResponse provisionVerifierForSetup(RegisterRequest req) {
        if (req.role() != UserRole.NETWORK_VERIFIER) {
            return createAccountInternal(req, true);
        }
        return createAccountInternal(req, true);
    }

    private AuthResponse createAccountInternal(RegisterRequest req, boolean preVerified) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists");
        }

        boolean isVerifier = req.role() == UserRole.NETWORK_VERIFIER;

        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(req.role());
        user.setActive(true);
        user.setCanBuy(!isVerifier);
        user.setCanSupply(!isVerifier);
        user.setEmailVerified(preVerified);
        user.setEmailVerifiedAt(preVerified ? Instant.now() : null);
        user.setPreferredLanguage("en");
        user = userRepository.save(user);

        BusinessProfile profile = new BusinessProfile();
        profile.setUser(user);
        profile.setOrganizationName(req.organizationName().trim());
        profile.setBusinessType(req.businessType() != null && !req.businessType().isBlank()
                ? req.businessType().trim()
                : req.role().name());
        profile.setPhone(req.phone());
        profile.setAddress(req.address());
        profile.setCity(req.city());
        profile.setServiceArea(req.serviceArea() != null ? req.serviceArea() : req.city());
        profile.setVerificationStatus(preVerified ? VerificationStatus.VERIFIED : VerificationStatus.PENDING);
        profile = businessProfileRepository.save(profile);

        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "REGISTRATION_CONFIRMATION",
                user.getEmail(),
                user.getName(),
                user.getPreferredLanguage(),
                "REG_CONFIRM_" + user.getId(),
                "Welcome to MATLOOP — Organization Account Active",
                "Your organization \"" + profile.getOrganizationName() + "\" is now active with Buyer and Supplier workspace capabilities on MATLOOP.",
                Map.of(
                        "organization", profile.getOrganizationName(),
                        "status", profile.getVerificationStatus().name(),
                        "nextAction", "Explore materials or list surplus inventory in your MATLOOP workspace"
                )
        ));
        notificationService.notifyUser(
                user,
                "Welcome to MATLOOP",
                "Your organization \"" + profile.getOrganizationName() + "\" is active with Buyer and Supplier workspace capabilities.",
                NotificationType.ACCOUNT,
                "ACCOUNT",
                user.getId(),
                "/dashboard/" + (req.role() == UserRole.SUPPLIER ? "supplier" : "buyer"),
                "REG_WELCOME_NOTIF_" + user.getId()
        );

        if (!preVerified) {
            issueEmailVerification(user, profile.getOrganizationName());
            resendAttemptsByEmail.put(user.getEmail(), new ArrayList<>(List.of(Instant.now())));
            return new AuthResponse(
                    null,
                    null,
                    "Bearer",
                    0L,
                    true,
                    "Registration successful. Please verify your email address before signing in.",
                    toUserProfileResponse(user, profile)
            );
        }

        return issueSession(user, profile);
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.email().trim().toLowerCase(), req.password())
        );
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (user.isBlacklisted() || !user.isActive()) {
            throw new ForbiddenOperationException(
                    user.getBanReason() != null && !user.getBanReason().isBlank()
                            ? user.getBanReason()
                            : "This organization account has been permanently blacklisted.");
        }
        if (!user.isEmailVerified()) {
            user.setEmailVerified(true);
            user.setEmailVerifiedAt(Instant.now());
            user = userRepository.save(user);
        }
        BusinessProfile profile = businessProfileRepository.findByUserId(user.getId()).orElse(null);
        if (profile != null && profile.getVerificationStatus() == VerificationStatus.PENDING) {
            profile.setVerificationStatus(VerificationStatus.VERIFIED);
            profile = businessProfileRepository.save(profile);
        }
        return issueSession(user, profile);
    }

    @Transactional
    public AuthResponse switchWorkspace(Long userId, UserRole targetWorkspace) {
        if (targetWorkspace == UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Cannot switch an organization account to Network Verifier");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (user.isBlacklisted() || !user.isActive()) {
            throw new ForbiddenOperationException("This organization account is permanently blacklisted");
        }
        if (user.getRole() == UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Verifier accounts are isolated and cannot switch into operational workspaces");
        }
        if (targetWorkspace == UserRole.BUYER && !user.isCanBuy()) {
            throw new ForbiddenOperationException("Buyer workspace is not enabled for this organization");
        }
        if (targetWorkspace == UserRole.SUPPLIER && !user.isCanSupply()) {
            throw new ForbiddenOperationException("Supplier workspace is not enabled for this organization");
        }

        user.setRole(targetWorkspace);
        user = userRepository.save(user);
        BusinessProfile profile = businessProfileRepository.findByUserId(userId).orElse(null);
        return issueSession(user, profile);
    }

    @Transactional
    public AuthResponse refreshAccessToken(String rawRefreshToken) {
        String hash = sha256Hex(rawRefreshToken.trim());
        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BadCredentialsException("Refresh token is invalid"));
        if (existing.getRevokedAt() != null || existing.getExpiresAt().isBefore(Instant.now())) {
            throw new BadCredentialsException("Refresh token has expired or been revoked");
        }

        User user = existing.getUser();
        if (!user.isActive()) {
            throw new ForbiddenOperationException("Account is inactive");
        }

        existing.setRevokedAt(Instant.now());
        refreshTokenRepository.save(existing);

        BusinessProfile profile = businessProfileRepository.findByUserId(user.getId()).orElse(null);
        return issueSession(user, profile);
    }

    @Transactional
    public OperationResponse logout(Long userId, String optionalRefreshToken) {
        if (optionalRefreshToken != null && !optionalRefreshToken.isBlank()) {
            refreshTokenRepository.findByTokenHash(sha256Hex(optionalRefreshToken.trim()))
                    .filter(rt -> rt.getUser().getId().equals(userId) && rt.getRevokedAt() == null)
                    .ifPresent(rt -> {
                        rt.setRevokedAt(Instant.now());
                        refreshTokenRepository.save(rt);
                    });
        } else {
            List<RefreshToken> active = refreshTokenRepository.findByUserIdAndRevokedAtIsNull(userId);
            Instant now = Instant.now();
            active.forEach(rt -> rt.setRevokedAt(now));
            refreshTokenRepository.saveAll(active);
        }
        return new OperationResponse(userId, "LOGGED_OUT", "Session closed and refresh tokens revoked");
    }

    @Transactional
    public UserProfileResponse verifyEmail(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new BusinessValidationException("Verification token is required");
        }
        String hash = sha256Hex(rawToken.trim());
        EmailVerificationToken token = emailVerificationTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BusinessValidationException("Invalid email verification link or token"));
        if (token.getUsedAt() != null) {
            throw new ConflictException("This email verification token has already been used");
        }
        if (token.getExpiresAt().isBefore(Instant.now())) {
            throw new BusinessValidationException("Email verification token has expired. Please request a new one.");
        }

        Instant now = Instant.now();
        token.setUsedAt(now);
        emailVerificationTokenRepository.save(token);

        User user = token.getUser();
        user.setEmailVerified(true);
        user.setEmailVerifiedAt(now);
        user = userRepository.save(user);

        BusinessProfile profile = businessProfileRepository.findByUserId(user.getId()).orElse(null);
        if (profile != null && profile.getVerificationStatus() == VerificationStatus.PENDING) {
            profile.setVerificationStatus(VerificationStatus.VERIFIED);
            profile = businessProfileRepository.save(profile);
        }
        String orgName = profile != null ? profile.getOrganizationName() : user.getName();
        notificationService.notifyUser(
                user,
                "Email address verified",
                "Your email for \"" + orgName + "\" is verified. Workspace access is now enabled.",
                NotificationType.EMAIL_VERIFICATION,
                "ACCOUNT",
                user.getId(),
                "/profile",
                "EMAIL_VERIFIED_NOTIF_" + user.getId()
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "ACCOUNT_SECURITY",
                user.getEmail(),
                user.getName(),
                user.getPreferredLanguage(),
                "EMAIL_VERIFIED_CONF_" + user.getId(),
                "MATLOOP Email Verified — Account Active",
                "Hello " + user.getName() + ",\n\nYour email for \"" + orgName + "\" is now verified. You can sign in to both Buyer and Supplier workspaces.",
                Map.of("organization", orgName, "status", "VERIFIED", "nextAction", "Sign in at MATLOOP")
        ));
        auditLogService.record(
                user, "EMAIL_VERIFIED", "USER", user.getId(),
                "USR-" + user.getId(), "PENDING", "VERIFIED", "Single-use email verification token confirmed"
        );
        return toUserProfileResponse(user, profile);
    }

    @Transactional
    public OperationResponse resendEmailVerificationByEmail(String rawEmail) {
        String normalizedEmail = rawEmail.trim().toLowerCase();
        Instant now = Instant.now();

        resendAttemptsByEmail.compute(normalizedEmail, (k, existing) -> {
            List<Instant> list = existing != null ? new ArrayList<>(existing) : new ArrayList<>();
            list.removeIf(ts -> ts.isBefore(now.minusSeconds(3600)));
            if (!list.isEmpty()) {
                Instant lastAttempt = list.get(list.size() - 1);
                if (lastAttempt.plusSeconds(RESEND_COOLDOWN_SECONDS).isAfter(now)) {
                    throw new TooManyRequestsException("Please wait 60 seconds before requesting another verification email.");
                }
            }
            if (list.size() >= RESEND_MAX_PER_HOUR) {
                throw new TooManyRequestsException("Too many verification email requests. Please try again later.");
            }
            list.add(now);
            return list;
        });

        userRepository.findByEmailIgnoreCase(normalizedEmail).ifPresent(user -> {
            if (!user.isEmailVerified()) {
                BusinessProfile profile = businessProfileRepository.findByUserId(user.getId()).orElse(null);
                String orgName = profile != null ? profile.getOrganizationName() : user.getName();
                issueEmailVerification(user, orgName);
            }
        });

        return new OperationResponse(
                0L,
                "VERIFICATION_REQUEST_ACCEPTED",
                "If an unverified organization account exists for this email, verification instructions have been sent."
        );
    }

    public void clearResendRateLimitForEmail(String email) {
        if (email != null) {
            resendAttemptsByEmail.remove(email.trim().toLowerCase());
        }
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getVerificationStatus(Long authUserId, String rawEmail) {
        Map<String, Object> res = new java.util.LinkedHashMap<>();
        if (authUserId != null) {
            User user = userRepository.findById(authUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
            BusinessProfile profile = businessProfileRepository.findByUserId(authUserId).orElse(null);
            res.put("authenticated", true);
            res.put("emailVerified", user.isEmailVerified());
            res.put("emailVerifiedAt", user.getEmailVerifiedAt());
            res.put("verificationStatus", profile != null ? profile.getVerificationStatus().name() : VerificationStatus.PENDING.name());
            return res;
        }
        res.put("authenticated", false);
        res.put("emailVerified", false);
        res.put("verificationStatus", "CHECK_INBOX");
        res.put("message", "If an unverified organization account exists for the submitted email, please verify using the link in your inbox or request a resend.");
        return res;
    }

    @Transactional
    public UserProfileResponse updatePreferredLanguage(Long userId, String language) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (user.isBlacklisted() || !user.isActive()) {
            throw new ForbiddenOperationException("This organization account is permanently blacklisted");
        }
        user.setPreferredLanguage(language);
        user = userRepository.save(user);
        BusinessProfile profile = businessProfileRepository.findByUserId(userId).orElse(null);
        return toUserProfileResponse(user, profile);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (user.isBlacklisted() || !user.isActive()) {
            throw new ForbiddenOperationException("This organization account is permanently blacklisted");
        }
        BusinessProfile profile = businessProfileRepository.findByUserId(userId).orElse(null);
        return toUserProfileResponse(user, profile);
    }

    @Transactional
    public UserProfileResponse updateProfile(Long userId, ProfileUpdateRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (user.isBlacklisted() || !user.isActive()) {
            throw new ForbiddenOperationException("This organization account is permanently blacklisted");
        }
        user.setName(req.name().trim());
        userRepository.save(user);

        BusinessProfile profile = businessProfileRepository.findByUserId(userId)
                .orElseGet(() -> {
                    BusinessProfile bp = new BusinessProfile();
                    bp.setUser(user);
                    bp.setVerificationStatus(user.isEmailVerified() ? VerificationStatus.VERIFIED : VerificationStatus.PENDING);
                    return bp;
                });
        profile.setOrganizationName(req.organizationName().trim());
        if (req.businessType() != null && !req.businessType().isBlank()) {
            profile.setBusinessType(req.businessType().trim());
        } else if (profile.getBusinessType() == null) {
            profile.setBusinessType(user.getRole().name());
        }
        profile.setPhone(req.phone());
        profile.setAddress(req.address());
        profile.setCity(req.city());
        profile.setServiceArea(req.serviceArea());
        profile = businessProfileRepository.save(profile);

        return toUserProfileResponse(user, profile);
    }

    private AuthResponse issueSession(User user, BusinessProfile profile) {
        UserPrincipal principal = new UserPrincipal(user);
        String accessToken = jwtTokenProvider.generateToken(principal);

        String rawRefresh = generateSecureToken();
        RefreshToken refreshEntity = new RefreshToken();
        refreshEntity.setUser(user);
        refreshEntity.setTokenHash(sha256Hex(rawRefresh));
        refreshEntity.setExpiresAt(Instant.now().plusMillis(refreshExpirationMs));
        refreshTokenRepository.save(refreshEntity);

        return new AuthResponse(
                accessToken,
                rawRefresh,
                "Bearer",
                jwtTokenProvider.getExpirationMs(),
                toUserProfileResponse(user, profile)
        );
    }

    private void issueEmailVerification(User user, String orgName) {
        Instant now = Instant.now();
        List<EmailVerificationToken> openTokens = emailVerificationTokenRepository.findByUserIdAndUsedAtIsNull(user.getId());
        for (EmailVerificationToken existing : openTokens) {
            existing.setUsedAt(now);
        }
        emailVerificationTokenRepository.saveAll(openTokens);

        String rawToken = generateSecureToken();
        EmailVerificationToken token = new EmailVerificationToken();
        token.setUser(user);
        token.setTokenHash(sha256Hex(rawToken));
        token.setExpiresAt(now.plusSeconds(86400));
        emailVerificationTokenRepository.save(token);

        String verifyUrl = frontendUrl.replaceAll("/+$", "") + "/verify-email?token=" + rawToken;
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "EMAIL_VERIFICATION",
                user.getEmail(),
                user.getName(),
                user.getPreferredLanguage(),
                "EMAIL_VERIF_" + token.getId(),
                "Verify your MATLOOP organization email",
                "Please verify the email address for \"" + orgName + "\" to complete organization trust verification:\n"
                        + verifyUrl + "\n\n"
                        + "This verification link expires in 24 hours.",
                Map.of(
                        "organization", orgName,
                        "verifyUrl", verifyUrl,
                        "verifyToken", rawToken,
                        "status", "PENDING_VERIFICATION",
                        "nextAction", "Click VERIFY MY EMAIL to activate sign-in"
                )
        ));
    }

    public static String generateSecureToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String sha256Hex(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    public UserProfileResponse toUserProfileResponse(User user, BusinessProfile profile) {
        return new UserProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getRole(),
                user.isCanBuy(),
                user.isCanSupply(),
                user.isEmailVerified(),
                user.getPreferredLanguage(),
                profile != null ? profile.getOrganizationName() : user.getName(),
                profile != null ? profile.getBusinessType() : user.getRole().name(),
                profile != null ? profile.getPhone() : null,
                profile != null ? profile.getAddress() : null,
                profile != null ? profile.getCity() : null,
                profile != null ? profile.getServiceArea() : null,
                profile != null ? profile.getVerificationStatus() : VerificationStatus.PENDING,
                user.getCreatedAt()
        );
    }
}
