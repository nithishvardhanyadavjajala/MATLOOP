package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.response.CircularityReportResponse;
import com.loopora.loopora_backend.dto.response.DashboardSummaryResponse;
import com.loopora.loopora_backend.entity.enums.MaterialCategory;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.security.UserPrincipal;
import com.loopora.loopora_backend.service.ReportAndDashboardService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api")
public class ReportController {

    private final ReportAndDashboardService reportService;
    private final SecurityUtils securityUtils;

    public ReportController(ReportAndDashboardService reportService, SecurityUtils securityUtils) {
        this.reportService = reportService;
        this.securityUtils = securityUtils;
    }

    @GetMapping("/reports/circularity")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER', 'NETWORK_VERIFIER')")
    public ResponseEntity<CircularityReportResponse> getCircularityReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) MaterialCategory category) {
        return ResponseEntity.ok(reportService.getCircularityReport(startDate, endDate, category));
    }

    @GetMapping("/reports/circularity/export")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER', 'NETWORK_VERIFIER')")
    public ResponseEntity<byte[]> exportCircularityCsv(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) MaterialCategory category) {
        byte[] csv = reportService.exportCircularityCsv(startDate, endDate, category);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"reloop-circularity-report.csv\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }

    @GetMapping("/dashboard/summary")
    public ResponseEntity<DashboardSummaryResponse> getDashboardSummary() {
        UserPrincipal current = securityUtils.getCurrentUser();
        return ResponseEntity.ok(reportService.getDashboardSummary(current.getId(), current.getRole()));
    }
}
