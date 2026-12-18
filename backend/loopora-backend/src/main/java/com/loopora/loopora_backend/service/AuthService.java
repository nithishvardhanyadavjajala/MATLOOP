package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.LoginRequest;
import com.loopora.loopora_backend.dto.request.ProfileUpdateRequest;
import com.loopora.loopora_backend.dto.request.RegisterRequest;
import com.loopora.loopora_backend.dto.response.AuthResponse;
import com.loopora.loopora_backend.dto.response.UserProfileResponse;
import com.loopora.loopora_backend.entity.BusinessProfile;
import com.loopora.loopora_backend.entity.User;
import com.loopora.loopora_backend.entity.enums.VerificationStatus;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.BusinessProfileRepository;
import com.loopora.loopora_backend.repository.UserRepository;
import com.loopora.loopora_backend.security.JwtTokenProvider;
import com.loopora.loopora_backend.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthService(
            UserRepository userRepository,
            BusinessProfileRepository businessProfileRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists");
        }

        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(req.role());
        user.setActive(true);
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
        profile.setVerificationStatus(VerificationStatus.VERIFIED);
        profile = businessProfileRepository.save(profile);

        UserPrincipal principal = new UserPrincipal(user);
        String token = jwtTokenProvider.generateToken(principal);
        return new AuthResponse(token, "Bearer", toUserProfileResponse(user, profile));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.email().trim().toLowerCase(), req.password())
        );
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        String token = jwtTokenProvider.generateToken(principal);
        UserProfileResponse profile = getProfile(principal.getId());
        return new AuthResponse(token, "Bearer", profile);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        BusinessProfile profile = businessProfileRepository.findByUserId(userId).orElse(null);
        return toUserProfileResponse(user, profile);
    }

    @Transactional
    public UserProfileResponse updateProfile(Long userId, ProfileUpdateRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setName(req.name().trim());
        userRepository.save(user);

        BusinessProfile profile = businessProfileRepository.findByUserId(userId)
                .orElseGet(() -> {
                    BusinessProfile bp = new BusinessProfile();
                    bp.setUser(user);
                    bp.setVerificationStatus(VerificationStatus.VERIFIED);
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

    public UserProfileResponse toUserProfileResponse(User user, BusinessProfile profile) {
        return new UserProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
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
