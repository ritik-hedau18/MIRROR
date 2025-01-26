package com.mirror.report;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/reports")
public class WeeklyReportController {

    private final WeeklyReportService service;

    public WeeklyReportController(WeeklyReportService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<WeeklyReport>> getReports(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return ResponseEntity.ok(service.getReportsForUser(userId));
    }

    @GetMapping("/latest")
    public ResponseEntity<WeeklyReport> getLatestReport(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return service.getLatestReport(userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<WeeklyReport> getReport(@PathVariable UUID id) {
        return service.getReport(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable UUID id) {
        return service.getReport(id)
                .map(report -> {
                    if (report.getPdfPath() == null) {
                        return ResponseEntity.notFound().<byte[]>build();
                    }
                    try {
                        byte[] pdfBytes = Files.readAllBytes(Paths.get(report.getPdfPath()));
                        return ResponseEntity.ok()
                                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"report-" + report.getReportWeek() + ".pdf\"")
                                .contentType(MediaType.APPLICATION_PDF)
                                .body(pdfBytes);
                    } catch (IOException e) {
                        return ResponseEntity.internalServerError().<byte[]>build();
                    }
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping(value = "/generate/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<String> generateReportStream(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        UUID userId = UUID.fromString(jwt.getSubject());
        LocalDate weekDate = date != null ? date : LocalDate.now();
        return service.generateWeeklyReportStream(userId, weekDate);
    }
}