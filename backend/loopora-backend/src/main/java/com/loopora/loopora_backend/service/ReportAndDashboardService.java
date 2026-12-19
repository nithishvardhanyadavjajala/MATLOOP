package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.response.CircularityReportResponse;
import com.loopora.loopora_backend.dto.response.CircularityReportResponse.CategoryCircularityMetric;
import com.loopora.loopora_backend.dto.response.CircularityReportResponse.PeriodCircularityMetric;
import com.loopora.loopora_backend.dto.response.DashboardSummaryResponse;
import com.loopora.loopora_backend.entity.Exchange;
import com.loopora.loopora_backend.entity.Material;
import com.loopora.loopora_backend.entity.MaterialRequest;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.repository.*;
import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class ReportAndDashboardService {

    private static final DateTimeFormatter PERIOD_FMT = DateTimeFormatter.ofPattern("yyyy-MM").withZone(ZoneOffset.UTC);

    private final MaterialRepository materialRepository;
    private final MaterialRequestRepository requestRepository;
    private final ExchangeRepository exchangeRepository;
    private final ListingFlagRepository flagRepository;
    private final NotificationService notificationService;

    public ReportAndDashboardService(
            MaterialRepository materialRepository,
            MaterialRequestRepository requestRepository,
            ExchangeRepository exchangeRepository,
            ListingFlagRepository flagRepository,
            NotificationService notificationService) {
        this.materialRepository = materialRepository;
        this.requestRepository = requestRepository;
        this.exchangeRepository = exchangeRepository;
        this.flagRepository = flagRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public CircularityReportResponse getCircularityReport(LocalDate startDate, LocalDate endDate, MaterialCategory categoryFilter) {
        return getCircularityReport(startDate, endDate, categoryFilter, null, null, UserRole.NETWORK_VERIFIER);
    }

    @Transactional(readOnly = true)
    public CircularityReportResponse getCircularityReport(
            LocalDate startDate,
            LocalDate endDate,
            MaterialCategory categoryFilter,
            ExchangeStatus statusFilter) {
        return getCircularityReport(startDate, endDate, categoryFilter, statusFilter, null, UserRole.NETWORK_VERIFIER);
    }

    @Transactional(readOnly = true)
    public CircularityReportResponse getCircularityReport(
            LocalDate startDate,
            LocalDate endDate,
            MaterialCategory categoryFilter,
            ExchangeStatus statusFilter,
            Long userId,
            UserRole role) {
        boolean platformScope = userId == null || role == UserRole.NETWORK_VERIFIER;
        Instant startInstant = startDate != null ? startDate.atStartOfDay().toInstant(ZoneOffset.UTC) : null;
        Instant endInstant = endDate != null ? endDate.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC) : null;

        List<Material> materials = (platformScope
                ? materialRepository.findAll()
                : materialRepository.findBySupplierIdOrderByCreatedAtDesc(userId)).stream()
                .filter(m -> categoryFilter == null || m.getCategory() == categoryFilter)
                .filter(m -> inRange(m.getCreatedAt(), startInstant, endInstant))
                .toList();

        List<MaterialRequest> requests = requestRepository.findAll().stream()
                .filter(r -> platformScope
                        || r.getBuyer().getId().equals(userId)
                        || r.getListing().getSupplier().getId().equals(userId))
                .filter(r -> categoryFilter == null || r.getListing().getCategory() == categoryFilter)
                .filter(r -> inRange(r.getCreatedAt(), startInstant, endInstant))
                .toList();

        List<Exchange> exchanges = exchangeRepository.findAll().stream()
                .filter(e -> platformScope
                        || e.getBuyer().getId().equals(userId)
                        || e.getSupplier().getId().equals(userId))
                .filter(e -> categoryFilter == null || e.getListing().getCategory() == categoryFilter)
                .filter(e -> statusFilter == null || e.getStatus() == statusFilter)
                .filter(e -> inRange(e.getCreatedAt(), startInstant, endInstant))
                .toList();

        long activeListings = materials.stream()
                .filter(m -> m.getStatus() == MaterialStatus.ACTIVE || m.getStatus() == MaterialStatus.PARTIALLY_RESERVED)
                .count();

        BigDecimal totalListedQty = materials.stream()
                .map(Material::getQuantity)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalRequestedQty = requests.stream()
                .map(MaterialRequest::getRequestedQty)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalAcceptedQty = requests.stream()
                .filter(r -> r.getStatus() == RequestStatus.ACCEPTED)
                .map(r -> r.getAgreedQty() != null ? r.getAgreedQty() : r.getRequestedQty())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalReservedQty = exchanges.stream()
                .filter(e -> e.getStatus() == ExchangeStatus.RESERVED
                        || e.getStatus() == ExchangeStatus.SCHEDULED
                        || e.getStatus() == ExchangeStatus.SUPPLIER_HANDED_OVER
                        || e.getStatus() == ExchangeStatus.BUYER_COLLECTED)
                .map(Exchange::getAgreedQty)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalCompletedQty = exchanges.stream()
                .filter(e -> e.getStatus() == ExchangeStatus.COMPLETED)
                .map(Exchange::getAgreedQty)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalVerifiedQty = exchanges.stream()
                .filter(e -> e.getStatus() == ExchangeStatus.VERIFIED)
                .map(e -> e.getVerifiedQty() != null ? e.getVerifiedQty() : e.getAgreedQty())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long completedExchanges = exchanges.stream().filter(e -> e.getStatus() == ExchangeStatus.COMPLETED).count();
        long disputedExchanges = exchanges.stream().filter(e -> e.getStatus() == ExchangeStatus.DISPUTED).count();
        long verifiedExchanges = exchanges.stream().filter(e -> e.getStatus() == ExchangeStatus.VERIFIED).count();
        long openFlags = platformScope
                ? flagRepository.countByStatus(FlagStatus.OPEN)
                : flagRepository.findByStatusOrderByCreatedAtDesc(FlagStatus.OPEN).stream()
                        .filter(f -> f.getListing().getSupplier().getId().equals(userId)
                                || f.getReporter().getId().equals(userId))
                        .count();

        Map<String, CategoryAccumulator> catMap = new LinkedHashMap<>();
        for (Material m : materials) {
            String key = m.getCategory().name();
            CategoryAccumulator acc = catMap.computeIfAbsent(key, k -> new CategoryAccumulator());
            acc.listingCount++;
            acc.listedQty = acc.listedQty.add(m.getQuantity());
        }
        for (Exchange e : exchanges) {
            String key = e.getListing().getCategory().name();
            CategoryAccumulator acc = catMap.computeIfAbsent(key, k -> new CategoryAccumulator());
            if (e.getStatus() == ExchangeStatus.RESERVED
                    || e.getStatus() == ExchangeStatus.SCHEDULED
                    || e.getStatus() == ExchangeStatus.SUPPLIER_HANDED_OVER
                    || e.getStatus() == ExchangeStatus.BUYER_COLLECTED) {
                acc.reservedQty = acc.reservedQty.add(e.getAgreedQty());
            } else if (e.getStatus() == ExchangeStatus.COMPLETED) {
                acc.completedQty = acc.completedQty.add(e.getAgreedQty());
            } else if (e.getStatus() == ExchangeStatus.VERIFIED) {
                BigDecimal vq = e.getVerifiedQty() != null ? e.getVerifiedQty() : e.getAgreedQty();
                acc.verifiedQty = acc.verifiedQty.add(vq);
            }
        }
        List<CategoryCircularityMetric> byCategory = catMap.entrySet().stream()
                .map(entry -> new CategoryCircularityMetric(
                        entry.getKey(),
                        entry.getValue().listingCount,
                        entry.getValue().listedQty,
                        entry.getValue().reservedQty,
                        entry.getValue().completedQty,
                        entry.getValue().verifiedQty
                ))
                .sorted(Comparator.comparing(CategoryCircularityMetric::verifiedQuantity).reversed())
                .toList();

        Map<String, PeriodAccumulator> periodMap = new TreeMap<>();
        for (Material m : materials) {
            String p = PERIOD_FMT.format(m.getCreatedAt());
            periodMap.computeIfAbsent(p, k -> new PeriodAccumulator()).listingsCreated++;
        }
        for (Exchange e : exchanges) {
            String p = PERIOD_FMT.format(e.getCreatedAt());
            PeriodAccumulator acc = periodMap.computeIfAbsent(p, k -> new PeriodAccumulator());
            if (e.getStatus() == ExchangeStatus.COMPLETED) {
                acc.exchangesCompleted++;
            } else if (e.getStatus() == ExchangeStatus.VERIFIED) {
                acc.exchangesVerified++;
                acc.verifiedQty = acc.verifiedQty.add(e.getVerifiedQty() != null ? e.getVerifiedQty() : e.getAgreedQty());
            }
        }
        List<PeriodCircularityMetric> byPeriod = periodMap.entrySet().stream()
                .map(entry -> new PeriodCircularityMetric(
                        entry.getKey(),
                        entry.getValue().listingsCreated,
                        entry.getValue().exchangesCompleted,
                        entry.getValue().exchangesVerified,
                        entry.getValue().verifiedQty
                ))
                .toList();

        Map<String, Long> statusBreakdown = new LinkedHashMap<>();
        for (ExchangeStatus st : ExchangeStatus.values()) {
            long c = exchanges.stream().filter(e -> e.getStatus() == st).count();
            if (c > 0) {
                statusBreakdown.put(st.name(), c);
            }
        }

        return new CircularityReportResponse(
                materials.size(),
                activeListings,
                totalListedQty,
                totalRequestedQty,
                totalAcceptedQty,
                totalReservedQty,
                totalCompletedQty,
                totalVerifiedQty,
                exchanges.size(),
                completedExchanges,
                disputedExchanges,
                verifiedExchanges,
                openFlags,
                byCategory,
                byPeriod,
                statusBreakdown,
                "SDG 12 & SDG 9 Measurement Rule: Totals reflect actual recorded platform events only. Verified exchanged quantities are strictly separated from listed, requested, accepted, reserved, and unverified quantities. No unverified carbon savings are claimed."
        );
    }

    @Transactional(readOnly = true)
    public byte[] exportCircularityPdf(
            LocalDate startDate,
            LocalDate endDate,
            MaterialCategory categoryFilter,
            ExchangeStatus statusFilter) {
        return exportCircularityPdf(startDate, endDate, categoryFilter, statusFilter, null, UserRole.NETWORK_VERIFIER);
    }

    @Transactional(readOnly = true)
    public byte[] exportCircularityPdf(
            LocalDate startDate,
            LocalDate endDate,
            MaterialCategory categoryFilter,
            ExchangeStatus statusFilter,
            Long userId,
            UserRole role) {
        CircularityReportResponse report = getCircularityReport(startDate, endDate, categoryFilter, statusFilter, userId, role);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4, 36, 36, 42, 36);
        PdfWriter.getInstance(doc, out);
        doc.open();

        Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16);
        Font subFont = FontFactory.getFont(FontFactory.HELVETICA, 10);
        Font headFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10);
        Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 9);

        doc.add(new Paragraph("MATLOOP Circularity & Material Reuse Audit Report", titleFont));
        String periodText = "Reporting Period: "
                + (startDate != null ? startDate.toString() : "All time")
                + " to "
                + (endDate != null ? endDate.toString() : "Present")
                + (categoryFilter != null ? " | Category: " + categoryFilter : "")
                + (statusFilter != null ? " | Status: " + statusFilter : "");
        doc.add(new Paragraph(periodText, subFont));
        doc.add(new Paragraph(" "));

        PdfPTable summaryTable = new PdfPTable(2);
        summaryTable.setWidthPercentage(100);
        addSummaryRow(summaryTable, "Metric", "Recorded Value", headFont);
        addSummaryRow(summaryTable, "Listed Quantity", String.valueOf(report.totalListedQuantity()), cellFont);
        addSummaryRow(summaryTable, "Requested Quantity", String.valueOf(report.totalRequestedQuantity()), cellFont);
        addSummaryRow(summaryTable, "Accepted Quantity", String.valueOf(report.totalAcceptedQuantity()), cellFont);
        addSummaryRow(summaryTable, "Reserved Quantity", String.valueOf(report.totalReservedQuantity()), cellFont);
        addSummaryRow(summaryTable, "Exchanged (Completed Awaiting Verifier)", String.valueOf(report.totalCompletedQuantity()), cellFont);
        addSummaryRow(summaryTable, "Verified Exchanged Quantity (SDG 12)", String.valueOf(report.totalVerifiedQuantity()), headFont);
        doc.add(summaryTable);
        doc.add(new Paragraph(" "));

        doc.add(new Paragraph("Category Breakdown", headFont));
        doc.add(new Paragraph(" "));
        PdfPTable catTable = new PdfPTable(5);
        catTable.setWidthPercentage(100);
        for (String h : List.of("Category", "Listings", "Listed Qty", "Reserved Qty", "Verified Qty")) {
            catTable.addCell(new PdfPCell(new Phrase(h, headFont)));
        }
        for (CategoryCircularityMetric c : report.byCategory()) {
            catTable.addCell(new PdfPCell(new Phrase(c.category(), cellFont)));
            catTable.addCell(new PdfPCell(new Phrase(String.valueOf(c.listingCount()), cellFont)));
            catTable.addCell(new PdfPCell(new Phrase(String.valueOf(c.listedQuantity()), cellFont)));
            catTable.addCell(new PdfPCell(new Phrase(String.valueOf(c.reservedQuantity()), cellFont)));
            catTable.addCell(new PdfPCell(new Phrase(String.valueOf(c.verifiedQuantity()), cellFont)));
        }
        doc.add(catTable);
        doc.add(new Paragraph(" "));
        doc.add(new Paragraph(report.measurementNote(), subFont));
        doc.close();
        return out.toByteArray();
    }

    private void addSummaryRow(PdfPTable table, String key, String val, Font font) {
        table.addCell(new PdfPCell(new Phrase(key, font)));
        table.addCell(new PdfPCell(new Phrase(val, font)));
    }

    @Transactional(readOnly = true)
    public byte[] exportCircularityCsv(LocalDate startDate, LocalDate endDate, MaterialCategory categoryFilter) {
        return exportCircularityCsv(startDate, endDate, categoryFilter, null, UserRole.NETWORK_VERIFIER);
    }

    @Transactional(readOnly = true)
    public byte[] exportCircularityCsv(
            LocalDate startDate,
            LocalDate endDate,
            MaterialCategory categoryFilter,
            Long userId,
            UserRole role) {
        boolean platformScope = userId == null || role == UserRole.NETWORK_VERIFIER;
        Instant startInstant = startDate != null ? startDate.atStartOfDay().toInstant(ZoneOffset.UTC) : null;
        Instant endInstant = endDate != null ? endDate.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC) : null;

        List<Exchange> exchanges = exchangeRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(e -> platformScope
                        || e.getBuyer().getId().equals(userId)
                        || e.getSupplier().getId().equals(userId))
                .filter(e -> categoryFilter == null || e.getListing().getCategory() == categoryFilter)
                .filter(e -> inRange(e.getCreatedAt(), startInstant, endInstant))
                .toList();

        StringBuilder sb = new StringBuilder();
        sb.append("Exchange ID,Listing Title,Category,Unit,Supplier,Buyer,Agreed Qty,Verified Qty,Status,Pickup Slot,Completed At\n");
        for (Exchange e : exchanges) {
            sb.append(e.getId()).append(',')
              .append(csvEscape(e.getListing().getTitle())).append(',')
              .append(e.getListing().getCategory()).append(',')
              .append(csvEscape(e.getListing().getUnit())).append(',')
              .append(csvEscape(e.getSupplier().getName())).append(',')
              .append(csvEscape(e.getBuyer().getName())).append(',')
              .append(e.getAgreedQty()).append(',')
              .append(e.getVerifiedQty() != null ? e.getVerifiedQty() : BigDecimal.ZERO).append(',')
              .append(e.getStatus()).append(',')
              .append(e.getPickupSlot() != null ? e.getPickupSlot() : "").append(',')
              .append(e.getCompletedAt() != null ? e.getCompletedAt() : "").append('\n');
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getDashboardSummary(Long userId, UserRole role) {
        Map<String, Object> metrics = new LinkedHashMap<>();
        BigDecimal verifiedQty = BigDecimal.ZERO;

        switch (role) {
            case SUPPLIER -> {
                List<Material> myMaterials = materialRepository.findBySupplierIdOrderByCreatedAtDesc(userId);
                long activeCount = myMaterials.stream()
                        .filter(m -> m.getStatus() == MaterialStatus.ACTIVE || m.getStatus() == MaterialStatus.PARTIALLY_RESERVED)
                        .count();
                BigDecimal availableStock = myMaterials.stream()
                        .map(Material::getAvailableQuantity)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                long pendingRequests = requestRepository.countByListingSupplierIdAndStatusIn(
                        userId, List.of(RequestStatus.PENDING, RequestStatus.COUNTERED_BY_BUYER));
                List<Exchange> myExchanges = exchangeRepository.findBySupplierIdOrderByCreatedAtDesc(userId);
                long activeExchanges = myExchanges.stream()
                        .filter(e -> e.getStatus() != ExchangeStatus.VERIFIED && e.getStatus() != ExchangeStatus.CANCELLED)
                        .count();
                verifiedQty = myExchanges.stream()
                        .filter(e -> e.getStatus() == ExchangeStatus.VERIFIED)
                        .map(e -> e.getVerifiedQty() != null ? e.getVerifiedQty() : e.getAgreedQty())
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                metrics.put("totalListings", myMaterials.size());
                metrics.put("activeListings", activeCount);
                metrics.put("availableStockTotal", availableStock);
                metrics.put("pendingRequests", pendingRequests);
                metrics.put("activeExchanges", activeExchanges);
                metrics.put("completedOrVerifiedExchanges", myExchanges.stream()
                        .filter(e -> e.getStatus() == ExchangeStatus.COMPLETED || e.getStatus() == ExchangeStatus.VERIFIED).count());
            }
            case BUYER -> {
                long openMarketplaceListings = materialRepository.countByStatus(MaterialStatus.ACTIVE)
                        + materialRepository.countByStatus(MaterialStatus.PARTIALLY_RESERVED);
                long myRequests = requestRepository.countByBuyerId(userId);
                long actionRequiredRequests = requestRepository.countByBuyerIdAndStatusIn(
                        userId, List.of(RequestStatus.COUNTERED_BY_SUPPLIER));
                List<Exchange> myExchanges = exchangeRepository.findByBuyerIdOrderByCreatedAtDesc(userId);
                long scheduledPickups = myExchanges.stream()
                        .filter(e -> e.getStatus() == ExchangeStatus.RESERVED || e.getStatus() == ExchangeStatus.SCHEDULED
                                || e.getStatus() == ExchangeStatus.SUPPLIER_HANDED_OVER)
                        .count();
                verifiedQty = myExchanges.stream()
                        .filter(e -> e.getStatus() == ExchangeStatus.VERIFIED)
                        .map(e -> e.getVerifiedQty() != null ? e.getVerifiedQty() : e.getAgreedQty())
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                metrics.put("availableMarketplaceListings", openMarketplaceListings);
                metrics.put("totalRequestsSubmitted", myRequests);
                metrics.put("counterOffersAwaitingReply", actionRequiredRequests);
                metrics.put("scheduledOrActivePickups", scheduledPickups);
                metrics.put("totalExchanges", myExchanges.size());
                metrics.put("verifiedExchanges", myExchanges.stream().filter(e -> e.getStatus() == ExchangeStatus.VERIFIED).count());
            }
            case NETWORK_VERIFIER -> {
                long openFlags = flagRepository.countByStatus(FlagStatus.OPEN);
                long disputedExchanges = exchangeRepository.countByStatus(ExchangeStatus.DISPUTED);
                long awaitingVerification = exchangeRepository.countByStatus(ExchangeStatus.COMPLETED);
                long verifiedCount = exchangeRepository.countByStatus(ExchangeStatus.VERIFIED);
                verifiedQty = exchangeRepository.findByStatusInOrderByCreatedAtDesc(List.of(ExchangeStatus.VERIFIED))
                        .stream()
                        .map(e -> e.getVerifiedQty() != null ? e.getVerifiedQty() : e.getAgreedQty())
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                metrics.put("openFlaggedListings", openFlags);
                metrics.put("disputedExchanges", disputedExchanges);
                metrics.put("awaitingVerification", awaitingVerification);
                metrics.put("verifiedExchanges", verifiedCount);
                metrics.put("totalListings", materialRepository.count());
                metrics.put("flaggedListings", materialRepository.countByStatus(MaterialStatus.FLAGGED));
            }
        }

        long unread = notificationService.getUnreadCount(userId);
        return new DashboardSummaryResponse(role.name(), metrics, verifiedQty, unread);
    }

    private boolean inRange(Instant ts, Instant start, Instant end) {
        if (ts == null) return false;
        if (start != null && ts.isBefore(start)) return false;
        if (end != null && !ts.isBefore(end)) return false;
        return true;
    }

    private String csvEscape(String value) {
        if (value == null) return "";
        String escaped = value.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }

    private static class CategoryAccumulator {
        long listingCount = 0;
        BigDecimal listedQty = BigDecimal.ZERO;
        BigDecimal reservedQty = BigDecimal.ZERO;
        BigDecimal completedQty = BigDecimal.ZERO;
        BigDecimal verifiedQty = BigDecimal.ZERO;
    }

    private static class PeriodAccumulator {
        long listingsCreated = 0;
        long exchangesCompleted = 0;
        long exchangesVerified = 0;
        BigDecimal verifiedQty = BigDecimal.ZERO;
    }
}
