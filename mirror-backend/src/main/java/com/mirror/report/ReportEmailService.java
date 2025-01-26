package com.mirror.report;

import jakarta.mail.internet.MimeMessage;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class ReportEmailService {

    private final JavaMailSender mailSender;

    public ReportEmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendWeeklyReportEmail(String toEmail, String subject, String htmlContent, byte[] pdfBytes, String pdfFilename) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            if (pdfBytes != null && pdfBytes.length > 0) {
                helper.addAttachment(pdfFilename, new ByteArrayResource(pdfBytes));
            }

            mailSender.send(message);
            System.out.println("Weekly report email successfully sent to: " + toEmail);
        } catch (Exception e) {
            // Log and absorb exception so it doesn't interrupt parent process
            System.err.println("Failed to send weekly report email to " + toEmail + ": " + e.getMessage());
        }
    }
}
