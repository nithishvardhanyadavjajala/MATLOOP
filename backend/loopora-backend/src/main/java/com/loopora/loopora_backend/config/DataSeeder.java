package com.loopora.loopora_backend.config;

import com.loopora.loopora_backend.entity.*;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.repository.*;
import com.loopora.loopora_backend.service.FileStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final BusinessProfileRepository profileRepository;
    private final MaterialRepository materialRepository;
    private final MaterialImageRepository materialImageRepository;
    private final MaterialRequestRepository requestRepository;
    private final ExchangeRepository exchangeRepository;
    private final HandoverProofRepository handoverProofRepository;
    private final ExchangeVerificationRepository verificationRepository;
    private final ListingFlagRepository flagRepository;
    private final NotificationRepository notificationRepository;
    private final FileStorageService fileStorageService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    public DataSeeder(
            UserRepository userRepository,
            BusinessProfileRepository profileRepository,
            MaterialRepository materialRepository,
            MaterialImageRepository materialImageRepository,
            MaterialRequestRepository requestRepository,
            ExchangeRepository exchangeRepository,
            HandoverProofRepository handoverProofRepository,
            ExchangeVerificationRepository verificationRepository,
            ListingFlagRepository flagRepository,
            NotificationRepository notificationRepository,
            FileStorageService fileStorageService,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.materialRepository = materialRepository;
        this.materialImageRepository = materialImageRepository;
        this.requestRepository = requestRepository;
        this.exchangeRepository = exchangeRepository;
        this.handoverProofRepository = handoverProofRepository;
        this.verificationRepository = verificationRepository;
        this.flagRepository = flagRepository;
        this.notificationRepository = notificationRepository;
        this.fileStorageService = fileStorageService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }
        createSampleImages();
        migrateLegacyDiskUploadsToDatabase();
        upgradeSampleSvgUrlsToRealPhotos();
        if (userRepository.count() > 0) {
            return;
        }
        log.info("Seeding initial ReLoop Market demo dataset...");

        User supplier1 = createUser("Arjun Mehta", "supplier@reloop.market", "Demo@1234", UserRole.SUPPLIER,
                "GreenMill Woodworks Pvt Ltd", "Manufacturer", "+91-98450-11223", "Plot 42, Peenya Industrial Area", "Bengaluru", "560058");
        User supplier2 = createUser("Meera Nair", "events@reloop.market", "Demo@1234", UserRole.SUPPLIER,
                "StageCraft Expo & Fixtures", "Event Organizer", "+91-98450-44556", "Sector 14, Whitefield Hub", "Bengaluru", "560066");
        User buyer1 = createUser("Rohan Kulkarni", "buyer@reloop.market", "Demo@1234", UserRole.BUYER,
                "EcoBuild Modular Studio", "Design & Build Studio", "+91-98450-77889", "Indiranagar 100ft Rd", "Bengaluru", "560038");
        User buyer2 = createUser("Ananya Rao", "makers@reloop.market", "Demo@1234", UserRole.BUYER,
                "Community Repair Collective", "Community Repair Lab", "+91-98450-99001", "Jayanagar 4th Block", "Bengaluru", "560011");
        User verifier = createUser("Dr. Kavita Sharma", "verifier@reloop.market", "Demo@1234", UserRole.NETWORK_VERIFIER,
                "Circularity Trust Council", "Network Verification Body", "+91-98450-00112", "MG Road Civic Center", "Bengaluru", "560001");

        Material m1 = createMaterial(supplier1,
                "Kiln-Dried Birch Plywood Offcuts", MaterialCategory.WOOD,
                "Clean CNC-cut birch plywood sheets left over from cabinetry batch production. Zero adhesive damage, flat stacked on pallets.",
                "100% FSC Baltic Birch Veneer Core", "1200mm x 600mm x 18mm",
                new BigDecimal("180.00"), new BigDecimal("140.00"), new BigDecimal("40.00"),
                "sheets", ConditionGrade.NEW_SURPLUS, "Peenya Phase II, Dock 4, Bengaluru", "Bengaluru", "560058",
                "Forklift loading available Mon-Sat 9:00-17:00. Buyer arranges flatbed or van.",
                MaterialStatus.PARTIALLY_RESERVED, "/api/uploads/birch-plywood.jpg");

        Material m2 = createMaterial(supplier2,
                "Modular Anodized Aluminum Stage Trusses", MaterialCategory.EVENT_FIXTURES,
                "Reusable interlocking 2m aluminum box truss segments used for two indoor tech summits. Includes spigot pins.",
                "6082-T6 Structural Aluminum Alloy", "2000mm x 290mm x 290mm",
                new BigDecimal("45.00"), new BigDecimal("45.00"), BigDecimal.ZERO,
                "pieces", ConditionGrade.LIKE_NEW, "Whitefield Expo Warehouse, Bengaluru", "Bengaluru", "560066",
                "Pickup by appointment with 24h notice. Ground-level bay access.",
                MaterialStatus.ACTIVE, "/api/uploads/aluminum-trusses.jpg");

        Material m3 = createMaterial(supplier1,
                "Heavy-Duty Collapsible HDPE Euro Crates", MaterialCategory.PACKAGING,
                "Sanitized reusable ventilated plastic crates suitable for dry component transport and warehouse shelving.",
                "Recyclable High-Density Polyethylene (HDPE)", "600mm x 400mm x 220mm",
                new BigDecimal("320.00"), new BigDecimal("220.00"), new BigDecimal("100.00"),
                "units", ConditionGrade.GOOD, "Peenya Phase II, Dock 2, Bengaluru", "Bengaluru", "560058",
                "Palletized in stacks of 40. Collection within 7 days of confirmation.",
                MaterialStatus.PARTIALLY_RESERVED, "/api/uploads/hdpe-crates.jpg");

        Material m4 = createMaterial(supplier2,
                "Commercial Stainless Steel Prep Tables", MaterialCategory.EQUIPMENT,
                "Two-tier SS-304 catering prep tables retired from pop-up culinary pavilion. Cleaned and structurally inspected.",
                "304 Food-Grade Stainless Steel", "1800mm x 700mm x 850mm",
                new BigDecimal("14.00"), new BigDecimal("14.00"), BigDecimal.ZERO,
                "units", ConditionGrade.REFURBISHED, "Electronic City Phase 1, Bengaluru", "Bengaluru", "560100",
                "Tail-lift truck recommended. Supplier staff assists with dock loading.",
                MaterialStatus.ACTIVE, "/api/uploads/stainless-tables.jpg");

        Material m5 = createMaterial(supplier1,
                "Double-Wall Corrugated Shipping Cartons", MaterialCategory.PAPER_CARDBOARD,
                "Unused overstock printed-free brown corrugated boxes from cancelled retail shipment. Dry stored.",
                "Virgin & Recycled Kraft Fiberboard (5-ply)", "500mm x 400mm x 350mm",
                new BigDecimal("600.00"), new BigDecimal("600.00"), BigDecimal.ZERO,
                "boxes", ConditionGrade.NEW_SURPLUS, "Bommasandra Industrial Park, Bengaluru", "Bengaluru", "560099",
                "Bundled in packs of 25. Self-pickup Mon-Fri.",
                MaterialStatus.ACTIVE, "/api/uploads/kraft-cartons.jpg");

        Material m6 = createMaterial(supplier2,
                "Upholstered Acoustic Partition Panels", MaterialCategory.TEXTILE,
                "Modular office & event acoustic dividers with recycled PET felt core and timber trim.",
                "Recycled PET Felt + Pine Frame", "1600mm x 1200mm x 45mm",
                new BigDecimal("30.00"), new BigDecimal("30.00"), BigDecimal.ZERO,
                "panels", ConditionGrade.GOOD, "Koramangala Depot, Bengaluru", "Bengaluru", "560034",
                "Protective blankets required during transit.",
                MaterialStatus.FLAGGED, "/api/uploads/acoustic-panels.jpg");

        // Verified completed exchange on m1 (40 sheets)
        MaterialRequest reqVerified = new MaterialRequest();
        reqVerified.setListing(m1);
        reqVerified.setBuyer(buyer1);
        reqVerified.setRequestedQty(new BigDecimal("40.00"));
        reqVerified.setAgreedQty(new BigDecimal("40.00"));
        reqVerified.setProposedTerms("Standard dock pickup, buyer brings straps");
        reqVerified.setPreferredPickupDate(LocalDate.now().minusDays(3));
        reqVerified.setStatus(RequestStatus.ACCEPTED);
        reqVerified = requestRepository.save(reqVerified);

        Exchange exVerified = new Exchange();
        exVerified.setRequest(reqVerified);
        exVerified.setListing(m1);
        exVerified.setSupplier(supplier1);
        exVerified.setBuyer(buyer1);
        exVerified.setAgreedQty(new BigDecimal("40.00"));
        exVerified.setPickupSlot(LocalDateTime.now().minusDays(2));
        exVerified.setCollectionLocation(m1.getLocation());
        exVerified.setSupplierConfirmed(true);
        exVerified.setSupplierConfirmedQty(new BigDecimal("40.00"));
        exVerified.setSupplierConfirmedAt(LocalDateTime.now().minusDays(2));
        exVerified.setBuyerConfirmed(true);
        exVerified.setBuyerConfirmedQty(new BigDecimal("40.00"));
        exVerified.setBuyerConfirmedAt(LocalDateTime.now().minusDays(2));
        exVerified.setVerifiedQty(new BigDecimal("40.00"));
        exVerified.setStatus(ExchangeStatus.VERIFIED);
        exVerified.setCompletedAt(LocalDateTime.now().minusDays(2));
        exVerified = exchangeRepository.save(exVerified);

        HandoverProof proof1 = new HandoverProof();
        proof1.setExchange(exVerified);
        proof1.setSubmittedBy(buyer1);
        proof1.setSupplierQty(new BigDecimal("40.00"));
        proof1.setBuyerQty(new BigDecimal("40.00"));
        proof1.setNotes("Signed dock receipt #RM-2026-01; all 40 birch sheets intact.");
        proof1.setDiscrepancyDetected(false);
        proof1.setConfirmedAt(LocalDateTime.now().minusDays(2));
        handoverProofRepository.save(proof1);

        ExchangeVerification ev1 = new ExchangeVerification();
        ev1.setExchange(exVerified);
        ev1.setVerifier(verifier);
        ev1.setDecision(VerificationDecision.VERIFIED);
        ev1.setVerifiedQty(new BigDecimal("40.00"));
        ev1.setNotes("Both parties matched 40 sheets with signed dock receipt.");
        ev1.setVerifiedAt(LocalDateTime.now().minusDays(1));
        verificationRepository.save(ev1);

        // Active scheduled exchange on m3 (100 units)
        MaterialRequest reqScheduled = new MaterialRequest();
        reqScheduled.setListing(m3);
        reqScheduled.setBuyer(buyer2);
        reqScheduled.setRequestedQty(new BigDecimal("100.00"));
        reqScheduled.setAgreedQty(new BigDecimal("100.00"));
        reqScheduled.setProposedTerms("Morning van collection in two stacks of 50");
        reqScheduled.setPreferredPickupDate(LocalDate.now().plusDays(2));
        reqScheduled.setStatus(RequestStatus.ACCEPTED);
        reqScheduled = requestRepository.save(reqScheduled);

        Exchange exScheduled = new Exchange();
        exScheduled.setRequest(reqScheduled);
        exScheduled.setListing(m3);
        exScheduled.setSupplier(supplier1);
        exScheduled.setBuyer(buyer2);
        exScheduled.setAgreedQty(new BigDecimal("100.00"));
        exScheduled.setPickupSlot(LocalDateTime.now().plusDays(2).withHour(10).withMinute(30));
        exScheduled.setCollectionLocation(m3.getLocation());
        exScheduled.setScheduleNotes("Gate pass issued for Community Repair Collective van");
        exScheduled.setStatus(ExchangeStatus.SCHEDULED);
        exchangeRepository.save(exScheduled);

        // Countered negotiation request on m2
        MaterialRequest reqCountered = new MaterialRequest();
        reqCountered.setListing(m2);
        reqCountered.setBuyer(buyer1);
        reqCountered.setRequestedQty(new BigDecimal("20.00"));
        reqCountered.setProposedTerms("Can we collect 18 trusses Friday afternoon?");
        reqCountered.setPreferredPickupDate(LocalDate.now().plusDays(4));
        reqCountered.setStatus(RequestStatus.COUNTERED_BY_SUPPLIER);

        RequestNegotiation neg1 = new RequestNegotiation();
        neg1.setRequest(reqCountered);
        neg1.setSender(buyer1);
        neg1.setSenderRole(UserRole.BUYER);
        neg1.setActionType(NegotiationAction.INITIAL_REQUEST);
        neg1.setProposedQty(new BigDecimal("24.00"));
        neg1.setProposedTerms("Requesting 24 truss segments for community pavilion");
        neg1.setMessage("Requesting 24 truss segments for community pavilion.");
        reqCountered.getNegotiations().add(neg1);

        RequestNegotiation neg2 = new RequestNegotiation();
        neg2.setRequest(reqCountered);
        neg2.setSender(supplier2);
        neg2.setSenderRole(UserRole.SUPPLIER);
        neg2.setActionType(NegotiationAction.COUNTER_OFFER);
        neg2.setProposedQty(new BigDecimal("20.00"));
        neg2.setProposedTerms("Can allocate 20 trusses immediately; remaining 25 reserved for local stage.");
        neg2.setMessage("Countering at 20 pieces so we keep matched corner joints together.");
        reqCountered.getNegotiations().add(neg2);
        requestRepository.save(reqCountered);

        // Open flag on m6 for verifier queue
        ListingFlag flag = new ListingFlag();
        flag.setListing(m6);
        flag.setReporter(buyer2);
        flag.setReason(FlagReason.UNSAFE_CONDITION);
        flag.setDescription("Please confirm fire-retardant spec and whether acoustic felt panels are free of moisture damage.");
        flag.setStatus(FlagStatus.OPEN);
        flagRepository.save(flag);

        Notification notif = new Notification();
        notif.setUser(buyer1);
        notif.setTitle("Counter-offer on Modular Aluminum Stage Trusses");
        notif.setMessage("StageCraft Expo proposed 20 pieces. Review and accept or counter in Requests.");
        notif.setType(NotificationType.REQUEST_UPDATED);
        notif.setReferenceType("REQUEST");
        notif.setReferenceId(reqCountered.getId());
        notificationRepository.save(notif);

        log.info("Demo dataset seeded successfully.");
    }

    private User createUser(String name, String email, String rawPassword, UserRole role,
                            String org, String bizType, String phone, String addr, String city, String area) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setActive(true);
        u = userRepository.save(u);

        BusinessProfile bp = new BusinessProfile();
        bp.setUser(u);
        bp.setOrganizationName(org);
        bp.setBusinessType(bizType);
        bp.setPhone(phone);
        bp.setAddress(addr);
        bp.setCity(city);
        bp.setServiceArea(area);
        bp.setVerificationStatus(VerificationStatus.VERIFIED);
        profileRepository.save(bp);
        return u;
    }

    private Material createMaterial(User supplier, String title, MaterialCategory category, String desc,
                                    String composition, String dimensions, BigDecimal qty, BigDecimal avail,
                                    BigDecimal reserved, String unit, ConditionGrade grade, String location,
                                    String city, String areaCode, String terms, MaterialStatus status, String imgUrl) {
        Material m = new Material();
        m.setSupplier(supplier);
        m.setTitle(title);
        m.setCategory(category);
        m.setDescription(desc);
        m.setComposition(composition);
        m.setDimensions(dimensions);
        m.setQuantity(qty);
        m.setAvailableQuantity(avail);
        m.setReservedQuantity(reserved);
        m.setUnit(unit);
        m.setConditionGrade(grade);
        m.setLocation(location);
        m.setCity(city);
        m.setAreaCode(areaCode);
        switch (areaCode) {
            case "560058" -> { m.setLatitude(13.0285); m.setLongitude(77.5197); }
            case "560066" -> { m.setLatitude(12.9698); m.setLongitude(77.7500); }
            case "560100" -> { m.setLatitude(12.8452); m.setLongitude(77.6602); }
            case "560099" -> { m.setLatitude(12.8168); m.setLongitude(77.6946); }
            case "560034" -> { m.setLatitude(12.9352); m.setLongitude(77.6245); }
            default -> { m.setLatitude(12.9716); m.setLongitude(77.5946); }
        }
        m.setAvailabilityStart(LocalDate.now());
        m.setAvailabilityEnd(LocalDate.now().plusDays(45));
        m.setPickupTerms(terms);
        m.setStatus(status);

        MaterialImage img = new MaterialImage();
        img.setListing(m);
        img.setFileUrl(imgUrl);
        img.setFileName(imgUrl.substring(imgUrl.lastIndexOf('/') + 1));
        img.setContentType("image/jpeg");
        img.setDisplayOrder(0);
        m.getImages().add(img);

        return materialRepository.save(m);
    }

    private void createSampleImages() {
        for (String key : new String[]{
                "birch-plywood.jpg",
                "aluminum-trusses.jpg",
                "hdpe-crates.jpg",
                "stainless-tables.jpg",
                "kraft-cartons.jpg",
                "acoustic-panels.jpg"
        }) {
            loadResourcePhotoToDb(key);
        }
    }

    private void loadResourcePhotoToDb(String fileKey) {
        try {
            ClassPathResource res = new ClassPathResource("seed-images/" + fileKey);
            if (res.exists()) {
                byte[] bytes = res.getInputStream().readAllBytes();
                fileStorageService.storeBytesIfAbsent(fileKey, fileKey, "image/jpeg", bytes);
            }
        } catch (IOException ex) {
            log.warn("Could not seed photo {}: {}", fileKey, ex.getMessage());
        }
    }

    private void upgradeSampleSvgUrlsToRealPhotos() {
        var mapping = java.util.Map.of(
                "/api/uploads/sample-wood.svg", "birch-plywood.jpg",
                "/api/uploads/sample-metal.svg", "aluminum-trusses.jpg",
                "/api/uploads/sample-packaging.svg", "hdpe-crates.jpg",
                "/api/uploads/sample-equipment.svg", "stainless-tables.jpg",
                "/api/uploads/sample-cardboard.svg", "kraft-cartons.jpg",
                "/api/uploads/sample-textile.svg", "acoustic-panels.jpg"
        );
        for (MaterialImage img : materialImageRepository.findAll()) {
            String replacement = mapping.get(img.getFileUrl());
            if (replacement != null) {
                img.setFileUrl("/api/uploads/" + replacement);
                img.setFileName(replacement);
                img.setContentType("image/jpeg");
                materialImageRepository.save(img);
            }
        }
    }

    private void migrateLegacyDiskUploadsToDatabase() {
        try {
            Path root = Paths.get(uploadDir).toAbsolutePath().normalize();
            if (!Files.exists(root) || !Files.isDirectory(root)) return;
            try (var stream = Files.list(root)) {
                stream.filter(Files::isRegularFile).forEach(path -> {
                    try {
                        String key = path.getFileName().toString();
                        String ct = Files.probeContentType(path);
                        if (ct == null) {
                            String lower = key.toLowerCase();
                            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) ct = "image/jpeg";
                            else if (lower.endsWith(".png")) ct = "image/png";
                            else if (lower.endsWith(".svg")) ct = "image/svg+xml";
                            else ct = "application/octet-stream";
                        }
                        fileStorageService.storeBytesIfAbsent(key, key, ct, Files.readAllBytes(path));
                    } catch (IOException ex) {
                        log.warn("Could not migrate legacy upload {}: {}", path.getFileName(), ex.getMessage());
                    }
                });
            }
        } catch (IOException ex) {
            log.warn("Legacy upload migration skipped: {}", ex.getMessage());
        }
    }

    private void writeSvgToDb(String fileKey, String bg, String fg, String title, String sub) {
        String svg = """
                <svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
                  <defs>
                    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%%" stop-color="%s"/>
                      <stop offset="100%%" stop-color="#0B2419"/>
                    </linearGradient>
                  </defs>
                  <rect width="800" height="500" fill="url(#g)"/>
                  <circle cx="670" cy="110" r="130" fill="%s" fill-opacity="0.08"/>
                  <circle cx="140" cy="410" r="170" fill="%s" fill-opacity="0.06"/>
                  <rect x="64" y="64" width="672" height="372" rx="20" fill="none" stroke="%s" stroke-opacity="0.25" stroke-width="2"/>
                  <text x="96" y="230" font-family="Inter, Arial, sans-serif" font-size="40" font-weight="700" fill="#FFFFFF" letter-spacing="2">%s</text>
                  <text x="96" y="280" font-family="Inter, Arial, sans-serif" font-size="22" fill="%s" opacity="0.9">%s</text>
                  <text x="96" y="385" font-family="Inter, Arial, sans-serif" font-size="15" fill="%s" opacity="0.65">MATLOOP • VERIFIED CIRCULAR INVENTORY</text>
                </svg>
                """.formatted(bg, fg, fg, fg, title, fg, sub, fg);
        fileStorageService.storeBytesIfAbsent(fileKey, fileKey, "image/svg+xml", svg.getBytes(StandardCharsets.UTF_8));
    }
}
