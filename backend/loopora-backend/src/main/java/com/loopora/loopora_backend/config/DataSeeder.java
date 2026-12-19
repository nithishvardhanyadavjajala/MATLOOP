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
        backfillWorkspaceCapabilities();
        seedExtraCatalogIfMissing();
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
        u.setCanBuy(role != UserRole.NETWORK_VERIFIER);
        u.setCanSupply(role != UserRole.NETWORK_VERIFIER);
        u.setEmailVerified(true);
        u.setEmailVerifiedAt(java.time.Instant.now());
        u.setPreferredLanguage("en");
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
        return createMaterialWithPricing(supplier, title, category, desc, composition, dimensions,
                qty, avail, reserved, unit, grade, location, city, areaCode, terms, status, imgUrl,
                (category == MaterialCategory.WOOD || category == MaterialCategory.EQUIPMENT) ? PricingMode.NEGOTIABLE
                        : (category == MaterialCategory.EVENT_FIXTURES ? PricingMode.FIXED : PricingMode.FREE),
                category == MaterialCategory.EQUIPMENT ? new BigDecimal("2800.00")
                        : (category == MaterialCategory.WOOD ? new BigDecimal("420.00")
                        : (category == MaterialCategory.EVENT_FIXTURES ? new BigDecimal("1950.00") : null)));
    }

    private Material createMaterialWithPricing(
            User supplier, String title, MaterialCategory category, String desc, String composition, String dimensions,
            BigDecimal qty, BigDecimal avail, BigDecimal reserved, String unit, ConditionGrade grade,
            String location, String city, String areaCode, String terms, MaterialStatus status, String imgUrl,
            PricingMode pricingMode, BigDecimal unitPrice) {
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
        m.setPricingMode(pricingMode != null ? pricingMode : PricingMode.FREE);
        m.setUnitPrice(m.getPricingMode() == PricingMode.FREE ? null : unitPrice);
        m.setCurrency("INR");
        m.setApproximateLocationOnly(Boolean.TRUE);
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

    private void seedExtraCatalogIfMissing() {
        User sup1 = userRepository.findByEmailIgnoreCase("supplier@reloop.market").orElse(null);
        User sup2 = userRepository.findByEmailIgnoreCase("events@reloop.market").orElse(null);
        if (sup1 == null && sup2 == null) {
            return;
        }
        User primarySup = sup1 != null ? sup1 : sup2;
        User secondarySup = sup2 != null ? sup2 : sup1;

        seedExtraItem(primarySup, "Reclaimed Burma Teak Timber Planks", MaterialCategory.WOOD,
                "Seasoned reclaimed teak planks salvaged from commercial interior retrofit. De-nailed, planed, and dry stacked on skids.",
                "100% Reclaimed Tectona Grandis Hardwood", "2400mm x 150mm x 38mm",
                new BigDecimal("120.00"), "planks", ConditionGrade.LIKE_NEW,
                "Peenya Industrial Area, Dock 3, Bengaluru", "Bengaluru", "560058",
                "Forklift loading available Mon-Sat 9:00-18:00.", "/api/uploads/reclaimed-teak-planks.jpg",
                PricingMode.NEGOTIABLE, new BigDecimal("850.00"));

        seedExtraItem(primarySup, "Cold-Rolled Galvanized Steel Sheet Coils", MaterialCategory.METAL,
                "Surplus prime-grade galvanized steel sheet coils from HVAC duct fabrication line. Moisture-wrapped on heavy pallets.",
                "GI Zinc-Coated Mild Steel (IS 277)", "1220mm width x 0.8mm gauge",
                new BigDecimal("450.00"), "kg", ConditionGrade.NEW_SURPLUS,
                "Bommasandra Phase II, Bengaluru", "Bengaluru", "560099",
                "Overhead crane loading provided at Bay 1.", "/api/uploads/aluminum-trusses.jpg",
                PricingMode.FIXED, new BigDecimal("92.00"));

        seedExtraItem(secondarySup, "Bare Copper Electrical Busbar Offcuts", MaterialCategory.METAL,
                "High-conductivity electrolytic tough pitch copper busbar trimmings from switchgear assembly. Clean and unoxidized.",
                "99.9% ETP Copper (Cu-ETP)", "600mm x 50mm x 10mm",
                new BigDecimal("85.00"), "kg", ConditionGrade.NEW_SURPLUS,
                "Whitefield Industrial Estate, Bengaluru", "Bengaluru", "560066",
                "Weighed on certified digital scale at dispatch.", "/api/uploads/aluminum-trusses.jpg",
                PricingMode.FIXED, new BigDecimal("740.00"));

        seedExtraItem(primarySup, "Recycled Polypropylene Industrial Shipping Pallets", MaterialCategory.PACKAGING,
                "4-way forklift-entry heavy-duty recycled PP pallets rated for 1500 kg dynamic load. Washed and stack-tested.",
                "100% Post-Industrial Recycled Polypropylene", "1200mm x 1000mm x 150mm",
                new BigDecimal("90.00"), "units", ConditionGrade.GOOD,
                "Peenya Phase II, Yard B, Bengaluru", "Bengaluru", "560058",
                "Minimum 10 pallets per dispatch or full-lot pickup.", "/api/uploads/hdpe-crates.jpg",
                PricingMode.NEGOTIABLE, new BigDecimal("520.00"));

        seedExtraItem(primarySup, "Clear Recycled PET Bottle Flakes & Granules", MaterialCategory.PLASTIC,
                "Hot-washed clear rPET granules packed in clean FIBC bulk bags for thermoforming and strapping extrusion.",
                "Food-Grade Recycled Polyethylene Terephthalate", "3mm uniform pellets (25kg bags)",
                new BigDecimal("600.00"), "kg", ConditionGrade.NEW_SURPLUS,
                "Electronic City Phase 1, Bengaluru", "Bengaluru", "560100",
                "Dry covered bay pickup or carrier pallet dispatch.", "/api/uploads/hdpe-crates.jpg",
                PricingMode.FIXED, new BigDecimal("115.00"));

        seedExtraItem(secondarySup, "Unbleached Organic Cotton Canvas Fabric Bolts", MaterialCategory.TEXTILE,
                "Mill-end surplus 12oz unbleached duck canvas rolls ideal for tote manufacturing, upholstery, and workwear.",
                "100% Unbleached Combed Cotton (340 GSM)", "1500mm width x 40m per roll",
                new BigDecimal("28.00"), "rolls", ConditionGrade.NEW_SURPLUS,
                "Koramangala Design Hub, Bengaluru", "Bengaluru", "560034",
                "Wrapped in moisture-proof sleeves; ready for dispatch.", "/api/uploads/recycled-felt-sheets.jpg",
                PricingMode.NEGOTIABLE, new BigDecimal("3600.00"));

        seedExtraItem(secondarySup, "Surplus Indigo Selvedge Denim Mill Rolls", MaterialCategory.TEXTILE,
                "Clean garment-factory leftover indigo denim bolts with consistent dye lot. Zero defects or water stains.",
                "98% Cotton, 2% Elastane Twill Weave", "1480mm width x 50m per roll",
                new BigDecimal("18.00"), "rolls", ConditionGrade.LIKE_NEW,
                "Bommasandra Apparel Park, Bengaluru", "Bengaluru", "560099",
                "Dock pickup or courier roll-wrapped.", "/api/uploads/acoustic-panels.jpg",
                PricingMode.FIXED, new BigDecimal("4200.00"));

        seedExtraItem(primarySup, "Reusable Air-Cushion & Bubble Wrap Packaging Rolls", MaterialCategory.PACKAGING,
                "Clean single-use electronics transit bubble wrap and air-cushion rolls collected and re-spooled for e-commerce reuse.",
                "Recyclable LDPE Air-Bubble Film", "1000mm width x 50m per roll",
                new BigDecimal("75.00"), "rolls", ConditionGrade.GOOD,
                "Peenya Dock 2, Bengaluru", "Bengaluru", "560058",
                "Free for verified circular packaging partners.", "/api/uploads/kraft-cartons.jpg",
                PricingMode.FREE, null);

        seedExtraItem(secondarySup, "Architectural Tempered Glass Partition Panels", MaterialCategory.OTHER,
                "12mm clear toughened glass office partition panels salvaged during corporate floor reconfiguration. Edges polished.",
                "12mm Toughened Safety Glass (EN 12150)", "2400mm x 1000mm x 12mm",
                new BigDecimal("22.00"), "panels", ConditionGrade.LIKE_NEW,
                "Whitefield Tech Park Bay, Bengaluru", "Bengaluru", "560066",
                "A-frame glass rack transport required.", "/api/uploads/stainless-tables.jpg",
                PricingMode.NEGOTIABLE, new BigDecimal("2100.00"));

        seedExtraItem(secondarySup, "Modular LED High-Bay Exhibition Lighting Fixtures", MaterialCategory.EVENT_FIXTURES,
                "150W aluminum UFO LED high-bay fixtures with MeanWell drivers, used across three indoor trade expos. Tested working.",
                "Die-Cast Aluminum Housing + Polycarbonate Lens", "340mm diameter x 180mm height",
                new BigDecimal("36.00"), "units", ConditionGrade.REFURBISHED,
                "Whitefield Expo Warehouse, Bengaluru", "Bengaluru", "560066",
                "Boxed individually with safety suspension chains.", "/api/uploads/aluminum-trusses.jpg",
                PricingMode.FREE, null);

        seedExtraItem(primarySup, "Precision Cast-Iron CNC Milling Machine Vises", MaterialCategory.EQUIPMENT,
                "6-inch hardened jaw precision machine vises retired after workshop tooling upgrade. Smooth lead-screw travel.",
                "Ductile Cast Iron Body + Hardened Tool Steel Jaws", "420mm x 160mm x 135mm",
                new BigDecimal("8.00"), "units", ConditionGrade.REFURBISHED,
                "Peenya Phase II, Tool Room 1, Bengaluru", "Bengaluru", "560058",
                "Crate packed; ideal for maker labs and repair shops.", "/api/uploads/stainless-tables.jpg",
                PricingMode.FREE, null);

        seedExtraItem(primarySup, "Kraft Honeycomb Protective Paperboard Sheets", MaterialCategory.PAPER_CARDBOARD,
                "Rigid 20mm kraft honeycomb void-fill and pallet-layering boards, clean and unprinted. Lightweight plastic-foam alternative.",
                "100% Recycled Kraft Paperboard Core", "1200mm x 800mm x 20mm",
                new BigDecimal("240.00"), "sheets", ConditionGrade.NEW_SURPLUS,
                "Electronic City Phase 1, Bengaluru", "Bengaluru", "560100",
                "Free for local manufacturers & community shippers.", "/api/uploads/kraft-cartons.jpg",
                PricingMode.FREE, null);
    }

    private void seedExtraItem(
            User supplier, String title, MaterialCategory category, String desc, String composition, String dimensions,
            BigDecimal qty, String unit, ConditionGrade grade, String location, String city, String areaCode,
            String terms, String imgUrl, PricingMode pricingMode, BigDecimal unitPrice) {
        boolean exists = materialRepository.findAll().stream()
                .anyMatch(m -> title.equalsIgnoreCase(m.getTitle()));
        if (exists) {
            return;
        }
        createMaterialWithPricing(supplier, title, category, desc, composition, dimensions,
                qty, qty, BigDecimal.ZERO, unit, grade, location, city, areaCode,
                terms, MaterialStatus.ACTIVE, imgUrl, pricingMode, unitPrice);
    }

    private void createSampleImages() {
        for (String key : new String[]{
                "birch-plywood.jpg",
                "aluminum-trusses.jpg",
                "hdpe-crates.jpg",
                "stainless-tables.jpg",
                "kraft-cartons.jpg",
                "acoustic-panels.jpg",
                "reclaimed-teak-planks.jpg",
                "recycled-felt-sheets.jpg"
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

    private void backfillWorkspaceCapabilities() {
        userRepository.findAll().forEach(u -> {
            boolean dirty = false;
            boolean isVerifier = u.getRole() == UserRole.NETWORK_VERIFIER;
            if (!isVerifier && (!u.isCanBuy() || !u.isCanSupply())) {
                u.setCanBuy(true);
                u.setCanSupply(true);
                dirty = true;
            }
            if (isVerifier && (u.isCanBuy() || u.isCanSupply())) {
                u.setCanBuy(false);
                u.setCanSupply(false);
                dirty = true;
            }
            if ((u.getEmail().endsWith("@reloop.market") || u.getEmail().endsWith("@matloop.com")) && !u.isEmailVerified()) {
                u.setEmailVerified(true);
                u.setEmailVerifiedAt(java.time.Instant.now());
                dirty = true;
            }
            if (dirty) {
                userRepository.save(u);
            }
        });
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
