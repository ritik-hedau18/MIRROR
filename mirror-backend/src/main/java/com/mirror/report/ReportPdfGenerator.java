package com.mirror.report;

import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.draw.SolidLine;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.LineSeparator;
import com.itextpdf.layout.properties.TextAlignment;
import com.mirror.correlation.Correlation;
import com.mirror.journal.EmotionVector;
import com.mirror.user.User;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.List;

@Service
public class ReportPdfGenerator {

    public void generateReportPdf(WeeklyReport report, User user, List<EmotionVector> vectors, List<Correlation> correlations, File outputFile) throws IOException {
        try (PdfWriter writer = new PdfWriter(new FileOutputStream(outputFile));
             PdfDocument pdf = new PdfDocument(writer);
             Document document = new Document(pdf)) {

            // Styled header
            Paragraph header = new Paragraph("MIRROR WEEKLY REPORT")
                    .setFontColor(new DeviceRgb(99, 102, 241)) // Violet/indigo accent
                    .setFontSize(24)
                    .setBold()
                    .setTextAlignment(TextAlignment.CENTER);
            document.add(header);

            Paragraph subtitle = new Paragraph("User: " + user.getEmail() + " | Week ending: " + report.getReportWeek())
                    .setFontSize(10)
                    .setTextAlignment(TextAlignment.CENTER)
                    .setFontColor(ColorConstants.GRAY);
            document.add(subtitle);

            // Add separator line
            SolidLine line1 = new SolidLine(1f);
            line1.setColor(ColorConstants.LIGHT_GRAY);
            document.add(new LineSeparator(line1));
            document.add(new Paragraph("\n"));

            // Core weekly digest text
            document.add(new Paragraph("WEEKLY INTELLIGENCE SUMMARY")
                    .setFontSize(16)
                    .setBold()
                    .setFontColor(new DeviceRgb(79, 70, 229)));

            // Parse markdown lines from report content and add them as paragraphs
            String[] lines = report.getContentText().split("\n");
            for (String line : lines) {
                String trimmed = line.trim();
                if (trimmed.isEmpty()) {
                    continue;
                }
                
                Paragraph p = new Paragraph(trimmed).setFontSize(11);
                
                // Simple markdown-like styling
                if (trimmed.startsWith("# ")) {
                    p = new Paragraph(trimmed.substring(2)).setFontSize(16).setBold().setFontColor(new DeviceRgb(79, 70, 229));
                } else if (trimmed.startsWith("## ")) {
                    p = new Paragraph(trimmed.substring(3)).setFontSize(14).setBold().setFontColor(new DeviceRgb(79, 70, 229));
                } else if (trimmed.startsWith("### ")) {
                    p = new Paragraph(trimmed.substring(4)).setFontSize(12).setBold();
                } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                    p = new Paragraph("•  " + trimmed.substring(2)).setFontSize(11);
                }
                
                document.add(p);
            }

            document.add(new Paragraph("\n"));
            SolidLine line2 = new SolidLine(1f);
            line2.setColor(ColorConstants.LIGHT_GRAY);
            document.add(new LineSeparator(line2));
            document.add(new Paragraph("\n"));

            // Correlations section
            document.add(new Paragraph("SIGNIFICANT WEEKLY CORRELATIONS")
                    .setFontSize(14)
                    .setBold()
                    .setFontColor(new DeviceRgb(79, 70, 229)));

            if (correlations == null || correlations.isEmpty()) {
                document.add(new Paragraph("No statistically significant correlations detected for this period. Upload more behavioral signals to uncover hidden patterns.")
                        .setFontSize(10)
                        .setFontColor(ColorConstants.DARK_GRAY));
            } else {
                for (Correlation c : correlations) {
                    String cleanSignalA = c.getSignalA().replace("::", " - ");
                    String cleanSignalB = c.getSignalB().replace("::", " - ");
                    String text = String.format("• %s vs %s: r = %.2f (p = %.3f)", cleanSignalA, cleanSignalB, c.getPearsonR(), c.getPValue());
                    document.add(new Paragraph(text).setFontSize(10));
                }
            }

            document.add(new Paragraph("\n"));
            Paragraph footer = new Paragraph("PRIVACY NOTICE: All analyzed signals are processed locally on your device and the cloud engine only handles metadata. Your raw journals remain encrypted at rest. MIRROR is not a medical diagnostic platform.")
                    .setFontSize(8)
                    .setFontColor(ColorConstants.GRAY)
                    .setTextAlignment(TextAlignment.CENTER);
            document.add(footer);
        }
    }
}