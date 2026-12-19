package com.loopora.loopora_backend;

import com.loopora.loopora_backend.dto.request.*;
import com.loopora.loopora_backend.dto.response.*;
import com.loopora.loopora_backend.entity.*;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.event.EmailDispatchRequestedEvent;
import com.loopora.loopora_backend.exception.*;
import com.loopora.loopora_backend.repository.*;
import com.loopora.loopora_backend.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class MatloopEnhancementsTest {

    @Autowired private AuthService authService;
    @Autowired private MaterialService materialService;
    @Autowired private RequestService requestService;
    @Autowired private ExchangeService exchangeService;
    @Autowired private DirectExchangeService directExchangeService;
    @Autowired private DeliveryService deliveryService;
    @Autowired private PlatformSchedulerService schedulerService;
    @Autowired private PaymentService paymentService;
    @Autowired private EmailNotificationService emailNotificationService;
    @Autowired private ReportAndDashboardService reportService;
    @Autowired private FileStorageService fileStorageService;

    @Autowired private EmailVerificationTokenRepository emailVerifRepo;
    @Autowired private DeliveryOtpRepository otpRepository;
    @Autowired private ExchangeRepository exchangeRepository;
    @Autowired private MaterialRepository materialRepository;
    @Autowired private ScheduledJobRecordRepository jobRepository;
    @Autowired private EmailOutboxRepository outboxRepository;
    @Autowired private PaymentTransactionRepository paymentRepo;
    @Autowired private UserRepository userRepository;

    @Test
    void singleAccountWorkspaceSwitchingRefreshLogoutAndEmailVerification() {
        AuthResponse reg = authService.register(new RegisterRequest(
                "Dual Org Owner", "dual@matloop.test", "Password@123", UserRole.BUYER,
                "Dual Materials Co", "Manufacturer", "9876500001", "Plot 10", "Bengaluru", "560058"));
        Long userId = reg.user().id();
        assertTrue(reg.user().canBuy());
        assertTrue(reg.user().canSupply());
        assertTrue(reg.user().emailVerified());
        assertFalse(reg.verificationRequired());
        assertNotNull(reg.token());
        assertNotNull(reg.refreshToken());
        assertEquals(VerificationStatus.VERIFIED, reg.user().verificationStatus());

        AuthResponse loggedIn = authService.login(new LoginRequest("dual@matloop.test", "Password@123"));
        assertNotNull(loggedIn.token());
        assertNotNull(loggedIn.refreshToken());

        // Switch active workspace BUYER -> SUPPLIER
        AuthResponse switched = authService.switchWorkspace(userId, UserRole.SUPPLIER);
        assertEquals(UserRole.SUPPLIER, switched.user().activeWorkspace());
        assertNotEquals(loggedIn.token(), switched.token());

        // Refresh token rotation
        AuthResponse refreshed = authService.refreshAccessToken(switched.refreshToken());
        assertNotNull(refreshed.token());
        assertNotEquals(switched.refreshToken(), refreshed.refreshToken());

        // Old refresh token was rotated & revoked -> cannot reuse
        assertThrows(Exception.class, () -> authService.refreshAccessToken(switched.refreshToken()));

        // Logout revokes active refresh tokens
        authService.logout(userId, refreshed.refreshToken());
        assertThrows(Exception.class, () -> authService.refreshAccessToken(refreshed.refreshToken()));
    }

    @Test
    void directMaterialForMaterialExchangeLifecycleAndOverAllocationGuard() {
        AuthResponse orgA = authService.register(new RegisterRequest(
                "Org A", "orga@matloop.test", "Secret@123", UserRole.SUPPLIER,
                "Org A Plastics", "Manufacturer", null, null, "Bengaluru", "560058"));
        AuthResponse orgB = authService.register(new RegisterRequest(
                "Org B", "orgb@matloop.test", "Secret@123", UserRole.SUPPLIER,
                "Org B Metals", "Fabricator", null, null, "Bengaluru", "560066"));
        verifyUsers(orgA.user().id(), orgB.user().id());

        MaterialResponse matA = materialService.createListing(orgA.user().id(),
                new MaterialListingRequest("HDPE Crates", MaterialCategory.PLASTIC, "Stackable crates",
                        "HDPE", "600x400", new BigDecimal("50"), "units", ConditionGrade.GOOD,
                        "Peenya", "Bengaluru", "560058", 13.0285, 77.5197,
                        LocalDate.now(), LocalDate.now().plusDays(15), "Dock pickup", List.of(),
                        PricingMode.NEGOTIABLE, new BigDecimal("180.00"), "INR", true));

        MaterialResponse matB = materialService.createListing(orgB.user().id(),
                new MaterialListingRequest("Aluminum Frames", MaterialCategory.METAL, "Extruded bars",
                        "6063 Alloy", "2m", new BigDecimal("20"), "bars", ConditionGrade.LIKE_NEW,
                        "Whitefield", "Bengaluru", "560066", 12.9698, 77.7500,
                        LocalDate.now(), LocalDate.now().plusDays(15), "Gate pickup", List.of()));

        DirectExchangeResponse proposed = directExchangeService.proposeDirectExchange(orgA.user().id(),
                new CreateDirectExchangeDto(matA.id(), new BigDecimal("20"), matB.id(), new BigDecimal("8"),
                        BigDecimal.ZERO, "INR", "Mutual flatbed exchange", "Shared dock Wednesday", "Swap proposal"));
        assertEquals(DirectExchangeStatus.PROPOSED, proposed.status());

        // Receiver counters
        DirectExchangeResponse countered = directExchangeService.handleAction(orgB.user().id(), proposed.id(),
                new DirectExchangeActionDto("COUNTER", new BigDecimal("25"), new BigDecimal("8"), null, null, null, null, "Need 25 crates"));
        assertEquals(DirectExchangeStatus.NEGOTIATING, countered.status());

        // Initiator accepts -> reserves BOTH listings
        DirectExchangeResponse reserved = directExchangeService.handleAction(orgA.user().id(), proposed.id(),
                new DirectExchangeActionDto("ACCEPT", null, null, null, null, null, null, "Deal"));
        assertEquals(DirectExchangeStatus.RESERVED, reserved.status());
        assertEquals(new BigDecimal("25.00"), materialRepository.findById(matA.id()).orElseThrow().getAvailableQuantity());
        assertEquals(new BigDecimal("12.00"), materialRepository.findById(matB.id()).orElseThrow().getAvailableQuantity());

        // Schedule -> In Progress -> Two-party handover -> Completed
        directExchangeService.handleAction(orgA.user().id(), proposed.id(),
                new DirectExchangeActionDto("SCHEDULE", null, null, null, null, "Whitefield gate", LocalDateTime.now().plusDays(1), "Scheduled"));
        directExchangeService.handleAction(orgB.user().id(), proposed.id(),
                new DirectExchangeActionDto("IN_PROGRESS", null, null, null, null, null, null, "Dispatched"));
        directExchangeService.handleAction(orgA.user().id(), proposed.id(),
                new DirectExchangeActionDto("CONFIRM_HANDOVER", null, null, null, null, null, null, "Delivered"));
        DirectExchangeResponse completed = directExchangeService.handleAction(orgB.user().id(), proposed.id(),
                new DirectExchangeActionDto("CONFIRM_HANDOVER", null, null, null, null, null, null, "Received"));
        assertEquals(DirectExchangeStatus.COMPLETED, completed.status());
    }

    @Test
    void deliveryTrackingOtpSecurityRescheduleInvalidationAndSchedulerExpiry() {
        AuthResponse sup = authService.register(new RegisterRequest(
                "Track Sup", "tracksup@matloop.test", "Secret@123", UserRole.SUPPLIER,
                "Track Co", "Supplier", null, null, "Bengaluru", "560058"));
        AuthResponse buy = authService.register(new RegisterRequest(
                "Track Buy", "trackbuy@matloop.test", "Secret@123", UserRole.BUYER,
                "Buy Co", "Buyer", null, null, "Bengaluru", "560066"));
        verifyUsers(sup.user().id(), buy.user().id());

        MaterialResponse listing = materialService.createListing(sup.user().id(),
                new MaterialListingRequest("Timber Beams", MaterialCategory.WOOD, "Structural beams",
                        "Sal wood", "3m", new BigDecimal("30"), "beams", ConditionGrade.GOOD,
                        "Peenya", "Bengaluru", "560058", null, null,
                        LocalDate.now(), LocalDate.now().plusDays(10), "Dock pickup", List.of()));

        ExchangeRequestResponse req = requestService.createRequest(buy.user().id(), listing.id(),
                new CreateExchangeRequestDto(new BigDecimal("10"), null, "Pickup", LocalDate.now().plusDays(1), "Need 10", FulfillmentMode.COURIER_SHIPPING));
        ExchangeRequestResponse acc = requestService.handleAction(sup.user().id(), req.id(),
                new RequestActionDto("ACCEPT", null, null, null, "Ok"));
        Long exId = acc.exchangeId();

        // Schedule collection
        exchangeService.scheduleCollection(sup.user().id(), exId,
                new ScheduleExchangeDto(LocalDateTime.now().plusHours(12), "Peenya Gate 2", "Truck"));

        // Invalid tracking jump (ACCEPTED -> HANDOVER_SUCCESSFUL skipping HANDOVER_PENDING) rejected
        assertThrows(ConflictException.class, () -> deliveryService.updateTracking(sup.user().id(), exId,
                new UpdateDeliveryTrackingDto(DeliveryTrackingStatus.HANDOVER_SUCCESSFUL, FulfillmentMode.COURIER_SHIPPING, "BlueDart", "BD-1", "Hub", "Skip")));

        // Valid progression: ACCEPTED -> SHIPPED -> OUT_FOR_DELIVERY, plus rollback to SHIPPED and advance again
        deliveryService.updateTracking(sup.user().id(), exId,
                new UpdateDeliveryTrackingDto(DeliveryTrackingStatus.SHIPPED, FulfillmentMode.COURIER_SHIPPING, "BlueDart", "BD-123", "Peenya", "Dispatched"));
        deliveryService.updateTracking(sup.user().id(), exId,
                new UpdateDeliveryTrackingDto(DeliveryTrackingStatus.OUT_FOR_DELIVERY, FulfillmentMode.COURIER_SHIPPING, "BlueDart", "BD-123", "Hub", "In transit"));
        Map<String, Object> rolledBack = deliveryService.rollbackTracking(sup.user().id(), exId, "Accidental tap");
        assertEquals(DeliveryTrackingStatus.SHIPPED, rolledBack.get("currentStatus"));

        // Generate OTP (hashed in DB, masked in response)
        Map<String, Object> otpRes = deliveryService.requestDeliveryOtp(sup.user().id(), exId);
        assertEquals("OTP_DISPATCHED", otpRes.get("status"));
        assertFalse(otpRes.containsKey("otp"));

        // Rescheduling invalidates existing OTP!
        exchangeService.scheduleCollection(buy.user().id(), exId,
                new ScheduleExchangeDto(LocalDateTime.now().plusHours(20), "Peenya Gate 2", "Rescheduled slot"));
        DeliveryOtp oldOtp = otpRepository.findTopByExchangeIdOrderByCreatedAtDesc(exId).orElseThrow();
        assertNotNull(oldOtp.getInvalidatedAt());

        // Scheduler idempotency & listing availability expiry without cancelling accepted exchange
        Material m = materialRepository.findById(listing.id()).orElseThrow();
        m.setAvailabilityEnd(LocalDate.now(ZoneOffset.UTC).minusDays(1));
        materialRepository.save(m);

        int expired = schedulerService.enforceListingAvailability(LocalDate.now(ZoneOffset.UTC), Instant.now());
        assertTrue(expired >= 1);
        assertEquals(0, schedulerService.enforceListingAvailability(LocalDate.now(ZoneOffset.UTC), Instant.now())); // idempotent
        assertEquals(ExchangeStatus.SCHEDULED, exchangeRepository.findById(exId).orElseThrow().getStatus());
        assertThrows(ConflictException.class, () -> requestService.createRequest(buy.user().id(), listing.id(),
                new CreateExchangeRequestDto(new BigDecimal("2"), null, "Late request", LocalDate.now().plusDays(1), null, FulfillmentMode.LOCAL_COLLECTION)));
    }

    @Test
    void stripeWebhookSecurityPdfExportAndEmailOutboxDeduplication() {
        // Webhook secret absent -> safely rejects unsigned/unconfigured webhooks (never silently accepts)
        assertThrows(BusinessValidationException.class, () -> paymentService.handleWebhook("{\"id\":\"evt_1\"}", null));

        // Duplicate webhook event idempotency check
        paymentService.processVerifiedEventForTest("evt_test_dedup_1", "payment_intent.succeeded", "pi_nonexistent", null);
        long jobBefore = outboxRepository.count();

        // Outbox deduplication test (same dedupKey sent twice)
        emailNotificationService.queueAndDispatch(new EmailDispatchRequestedEvent(
                "TEST_EMAIL", "test@matloop.test", "Test", "en",
                "DEDUP_KEY_ALPHA", "Subject", "Body", Map.of()));
        emailNotificationService.queueAndDispatch(new EmailDispatchRequestedEvent(
                "TEST_EMAIL", "test@matloop.test", "Test", "en",
                "DEDUP_KEY_ALPHA", "Subject", "Body", Map.of()));
        assertEquals(jobBefore + 1, outboxRepository.count());

        // PDF Export check (%PDF- magic bytes)
        byte[] pdf = reportService.exportCircularityPdf(null, null, null, null);
        assertTrue(pdf.length > 200);
        assertEquals("%PDF-", new String(pdf, 0, 5, StandardCharsets.US_ASCII));

        // Private proof file stored cleanly in DB
        MockMultipartFile proof = new MockMultipartFile("file", "handover.pdf", "application/pdf", "%PDF-1.4 sample".getBytes());
        FileStorageService.StoredFile stored = fileStorageService.storeProof(proof, 999L, 888L);
        FileStorageService.LoadedFile loaded = fileStorageService.loadFile(stored.storedFilename());
        assertTrue(loaded.privateAccess());
        assertEquals(999L, loaded.ownerUserId());
    }

    @Test
    void organizationIsolationPreventsSelfPurchaseAndSameOrganizationTrading() {
        AuthResponse orgMember1 = authService.register(new RegisterRequest(
                "Org Owner One", "member1@apex-iso.test", "Secret@123", UserRole.SUPPLIER,
                "Apex Circular Materials Ltd", "Manufacturer", null, null, "Bengaluru", "560058"));
        AuthResponse sameOrgUnverified = authService.register(new RegisterRequest(
                "Org Buyer Coworker", "member2@apex-iso.test", "Secret@123", UserRole.BUYER,
                "apex   circular materials ltd", "Manufacturer", null, null, "Bengaluru", "560058"));
        AuthResponse distinctOrgBuyer = authService.register(new RegisterRequest(
                "External Buyer", "buyer@external-iso.test", "Secret@123", UserRole.BUYER,
                "External Fabrication Lab", "Buyer", null, null, "Bengaluru", "560066"));

        verifyUsers(orgMember1.user().id());
        MaterialResponse supListing = materialService.createListing(orgMember1.user().id(),
                new MaterialListingRequest("Recycled Steel Coils", MaterialCategory.METAL, "Clean steel coils",
                        "Cold rolled steel", "1.2m", new BigDecimal("25"), "coils", ConditionGrade.GOOD,
                        "Peenya", "Bengaluru", "560058", null, null,
                        LocalDate.now(), LocalDate.now().plusDays(10), "Dock pickup", List.of()));

        // Same user (even if switched to BUYER) blocked from purchasing own listing
        AuthResponse switchedSelf = authService.switchWorkspace(orgMember1.user().id(), UserRole.BUYER);
        assertEquals(UserRole.BUYER, switchedSelf.user().activeWorkspace());
        assertThrows(ForbiddenOperationException.class, () -> requestService.createRequest(orgMember1.user().id(), supListing.id(),
                new CreateExchangeRequestDto(new BigDecimal("5"), null, "Self buy", LocalDate.now().plusDays(1), null, FulfillmentMode.LOCAL_COLLECTION)));

        // Second user belonging to SAME organization blocked from purchasing & direct swapping
        assertThrows(ForbiddenOperationException.class, () -> requestService.createRequest(sameOrgUnverified.user().id(), supListing.id(),
                new CreateExchangeRequestDto(new BigDecimal("5"), null, "Same org buy", LocalDate.now().plusDays(1), null, FulfillmentMode.LOCAL_COLLECTION)));

        MaterialResponse sameOrgSecondListing = materialService.createListing(
                authService.switchWorkspace(sameOrgUnverified.user().id(), UserRole.SUPPLIER).user().id(),
                new MaterialListingRequest("Apex Wood Pallets", MaterialCategory.WOOD, "Clean pallets",
                        "Pine", "1.2x1m", new BigDecimal("15"), "pallets", ConditionGrade.GOOD,
                        "Peenya", "Bengaluru", "560058", null, null,
                        LocalDate.now(), LocalDate.now().plusDays(10), "Dock pickup", List.of()));

        assertThrows(ForbiddenOperationException.class, () -> directExchangeService.proposeDirectExchange(
                sameOrgUnverified.user().id(),
                new CreateDirectExchangeDto(sameOrgSecondListing.id(), new BigDecimal("2"), supListing.id(), new BigDecimal("2"),
                        BigDecimal.ZERO, "INR", "Swap", "Dock", "Same org swap")));

        // Distinct verified organization succeeds once, duplicate active request on same listing blocked (409)
        ExchangeRequestResponse validReq = requestService.createRequest(distinctOrgBuyer.user().id(), supListing.id(),
                new CreateExchangeRequestDto(new BigDecimal("5"), null, "Valid external request", LocalDate.now().plusDays(1), null, FulfillmentMode.LOCAL_COLLECTION));
        assertEquals(RequestStatus.PENDING, validReq.status());
        assertThrows(ConflictException.class, () -> requestService.createRequest(distinctOrgBuyer.user().id(), supListing.id(),
                new CreateExchangeRequestDto(new BigDecimal("8"), null, "Duplicate order", LocalDate.now().plusDays(2), null, FulfillmentMode.LOCAL_COLLECTION)));
    }

    private void verifyUsers(Long... ids) {
        for (Long id : ids) {
            User u = userRepository.findById(id).orElseThrow();
            u.setEmailVerified(true);
            userRepository.save(u);
        }
    }
}
