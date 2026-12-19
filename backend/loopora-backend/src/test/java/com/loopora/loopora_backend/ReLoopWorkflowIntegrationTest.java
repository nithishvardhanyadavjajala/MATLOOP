package com.loopora.loopora_backend;

import com.loopora.loopora_backend.dto.request.*;
import com.loopora.loopora_backend.dto.response.*;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.repository.UserRepository;
import com.loopora.loopora_backend.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class ReLoopWorkflowIntegrationTest {

    @Autowired
    private AuthService authService;
    @Autowired
    private MaterialService materialService;
    @Autowired
    private RequestService requestService;
    @Autowired
    private ExchangeService exchangeService;
    @Autowired
    private ModerationAndVerificationService moderationService;
    @Autowired
    private ReportAndDashboardService reportService;
    @Autowired
    private UserRepository userRepository;

    private void verifyUserForTest(Long userId) {
        var u = userRepository.findById(userId).orElseThrow();
        u.setEmailVerified(true);
        userRepository.save(u);
    }

    @Test
    void completeEndToEndWorkflowWithDiscrepancyAndVerification() {
        // 1. Register Supplier, Buyer 1, Buyer 2, Verifier
        AuthResponse supplier = authService.register(new RegisterRequest(
                "Test Supplier", "sup1@test.local", "Secret@123", UserRole.SUPPLIER,
                "TimberCraft Ltd", "Manufacturer", "9999999999", "Plot 1", "Bengaluru", "560001"));
        AuthResponse buyer1 = authService.register(new RegisterRequest(
                "Test Buyer One", "buy1@test.local", "Secret@123", UserRole.BUYER,
                "BuildCo", "Workshop", "8888888888", "Road 2", "Bengaluru", "560002"));
        AuthResponse buyer2 = authService.register(new RegisterRequest(
                "Test Buyer Two", "buy2@test.local", "Secret@123", UserRole.BUYER,
                "MakerSpace", "Community", "7777777777", "Road 3", "Bengaluru", "560003"));
        AuthResponse verifier = authService.provisionVerifierForSetup(new RegisterRequest(
                "Test Verifier", "ver1@test.local", "Secret@123", UserRole.NETWORK_VERIFIER,
                "Trust Council", "Verifier", "6666666666", "HQ", "Bengaluru", "560001"));

        Long supplierId = supplier.user().id();
        Long buyer1Id = buyer1.user().id();
        Long buyer2Id = buyer2.user().id();
        Long verifierId = verifier.user().id();
        verifyUserForTest(supplierId);
        verifyUserForTest(buyer1Id);
        verifyUserForTest(buyer2Id);

        // 2. Negative test: Hazardous material blocked
        assertThrows(BusinessValidationException.class, () -> materialService.createListing(supplierId,
                new MaterialListingRequest("Asbestos Sheets", MaterialCategory.CONSTRUCTION_OFFCUTS,
                        "Old asbestos roof panels", "Asbestos fiber", "1x1m",
                        new BigDecimal("10"), "sheets", ConditionGrade.FAIR,
                        "Depot", "Bengaluru", "560001", null, null,
                        LocalDate.now(), LocalDate.now().plusDays(5), "Pickup", null)));

        // 3. Supplier creates valid listing (100 kg)
        MaterialResponse listing = materialService.createListing(supplierId,
                new MaterialListingRequest("Clean Pine Offcuts", MaterialCategory.WOOD,
                        "Dry pine blocks from furniture line", "Kiln-dried pine", "300x100mm",
                        new BigDecimal("100.00"), "kg", ConditionGrade.NEW_SURPLUS,
                        "Peenya Dock 1, Bengaluru", "Bengaluru", "560058", null, null,
                        LocalDate.now(), LocalDate.now().plusDays(20), "Mon-Fri dock pickup", List.of(),
                        com.loopora.loopora_backend.entity.enums.PricingMode.NEGOTIABLE, new BigDecimal("350.00"), "INR", true));
        assertEquals(new BigDecimal("100.00"), listing.availableQuantity());

        // 4. Buyer1 requests 70 kg, Buyer2 requests 60 kg (both <= 100 initially)
        ExchangeRequestResponse r1 = requestService.createRequest(buyer1Id, listing.id(),
                new CreateExchangeRequestDto(new BigDecimal("70.00"), null, "Can pick up tomorrow", LocalDate.now().plusDays(1), "Need 70 kg", com.loopora.loopora_backend.entity.enums.FulfillmentMode.LOCAL_COLLECTION));
        ExchangeRequestResponse r2 = requestService.createRequest(buyer2Id, listing.id(),
                new CreateExchangeRequestDto(new BigDecimal("60.00"), null, "Need 60 kg", LocalDate.now().plusDays(2), "Need 60 kg", com.loopora.loopora_backend.entity.enums.FulfillmentMode.LOCAL_COLLECTION));

        // 5. Supplier counters Buyer1 at 65 kg -> Buyer1 accepts -> reserves 65 kg
        ExchangeRequestResponse r1Countered = requestService.handleAction(supplierId, r1.id(),
                new RequestActionDto("COUNTER", new BigDecimal("65.00"), null, "Can allocate 65 kg max", "Countering at 65 kg"));
        assertEquals(RequestStatus.COUNTERED_BY_SUPPLIER, r1Countered.status());
        assertEquals(2, r1Countered.negotiations().size());

        ExchangeRequestResponse r1Accepted = requestService.handleAction(buyer1Id, r1.id(),
                new RequestActionDto("ACCEPT", null, null, null, "Agreed on 65 kg"));
        assertEquals(RequestStatus.ACCEPTED, r1Accepted.status());
        assertNotNull(r1Accepted.exchangeId());

        // 6. Concurrency/over-allocation guard: Supplier tries to accept Buyer2's 60 kg when only 35 kg remain -> 409 Conflict
        assertThrows(ConflictException.class, () -> requestService.handleAction(supplierId, r2.id(),
                new RequestActionDto("ACCEPT", null, null, null, "Accepting")));

        // 7. Authorization guard: Buyer2 cannot edit Supplier's listing
        assertThrows(ForbiddenOperationException.class, () -> materialService.archiveListing(buyer2Id, listing.id()));

        // 8. Schedule collection & confirm with discrepancy -> moves to DISPUTED -> Verifier resolves to VERIFIED
        ExchangeResponse scheduled = exchangeService.scheduleCollection(buyer1Id, r1Accepted.exchangeId(),
                new ScheduleExchangeDto(LocalDateTime.now().plusDays(1), "Peenya Dock 1", "Van KA-01"));
        assertEquals(ExchangeStatus.SCHEDULED, scheduled.status());

        exchangeService.confirmHandover(supplierId, scheduled.id(),
                new HandoverConfirmDto(new BigDecimal("65.00"), null, "Loaded 65 kg"));
        ExchangeResponse disputed = exchangeService.confirmHandover(buyer1Id, scheduled.id(),
                new HandoverConfirmDto(new BigDecimal("62.00"), null, "Weighed 62 kg on arrival"));
        assertEquals(ExchangeStatus.DISPUTED, disputed.status());
        assertTrue(disputed.handoverProof().discrepancyDetected());

        ExchangeResponse verified = moderationService.verifyExchange(verifierId, disputed.id(),
                new VerifyExchangeDto(VerificationDecision.DISPUTE_RESOLVED, new BigDecimal("62.00"), "Scale ticket verified at 62 kg"));
        assertEquals(ExchangeStatus.VERIFIED, verified.status());
        assertEquals(new BigDecimal("62.00"), verified.verifiedQty());

        // 9. Circularity report counts verified qty (62.00) separately from listed (100.00),
        //    and a brand-new organization with zero activity gets zero metrics
        CircularityReportResponse report = reportService.getCircularityReport(null, null, MaterialCategory.WOOD);
        assertTrue(report.totalVerifiedQuantity().compareTo(new BigDecimal("62.00")) >= 0);
        assertTrue(report.totalListedQuantity().compareTo(new BigDecimal("100.00")) >= 0);

        AuthResponse freshOrg = authService.register(new RegisterRequest(
                "Fresh Org", "freshorg@test.local", "Secret@123", UserRole.BUYER,
                "Fresh Plastics Co", "Buyer", null, null, "Bengaluru", "560001"));
        CircularityReportResponse zeroReport = reportService.getCircularityReport(
                null, null, null, null, freshOrg.user().id(), UserRole.BUYER);
        assertEquals(0, zeroReport.totalListings());
        assertEquals(BigDecimal.ZERO, zeroReport.totalListedQuantity());
        assertEquals(BigDecimal.ZERO, zeroReport.totalRequestedQuantity());
        assertEquals(BigDecimal.ZERO, zeroReport.totalVerifiedQuantity());
        assertEquals(0, zeroReport.totalExchanges());
    }
}
