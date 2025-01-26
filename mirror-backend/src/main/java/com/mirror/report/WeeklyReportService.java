package com.mirror.report;

import com.mirror.archetype.BehavioralArchetype;
import com.mirror.archetype.ArchetypeRepository;
import com.mirror.behavioral.BehavioralEvent;
import com.mirror.behavioral.BehavioralEventRepository;
import com.mirror.correlation.Correlation;
import com.mirror.correlation.CorrelationRepository;
import com.mirror.journal.EmotionVector;
import com.mirror.journal.EmotionVectorRepository;
import com.mirror.user.User;
import com.mirror.user.UserRepository;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.*;

@Service
public class WeeklyReportService {

    private final WeeklyReportRepository weeklyReportRepository;
    private final BehavioralEventRepository eventRepository;
    private final EmotionVectorRepository vectorRepository;
    private final CorrelationRepository correlationRepository;
    private final ArchetypeRepository archetypeRepository;
    private final UserRepository userRepository;
    private final ChatClient ollamaChatClient;
    private final ChatClient groqChatClient;
    private final ChatMemory chatMemory;
    private final ReportPdfGenerator pdfGenerator;
    private final ReportEmailService emailService;

    public WeeklyReportService(WeeklyReportRepository weeklyReportRepository,
                               BehavioralEventRepository eventRepository,
                               EmotionVectorRepository vectorRepository,
                               CorrelationRepository correlationRepository,
                               ArchetypeRepository archetypeRepository,
                               UserRepository userRepository,
                               @Qualifier("ollamaChatClient") ChatClient ollamaChatClient,
                               @Qualifier("groqChatClient") ChatClient groqChatClient,
                               ChatMemory chatMemory,
                               ReportPdfGenerator pdfGenerator,
                               ReportEmailService emailService) {
        this.weeklyReportRepository = weeklyReportRepository;
        this.eventRepository = eventRepository;
        this.vectorRepository = vectorRepository;
        this.correlationRepository = correlationRepository;
        this.archetypeRepository = archetypeRepository;
        this.userRepository = userRepository;
        this.ollamaChatClient = ollamaChatClient;
        this.groqChatClient = groqChatClient;
        this.chatMemory = chatMemory;
        this.pdfGenerator = pdfGenerator;
        this.emailService = emailService;
    }

    public List<WeeklyReport> getReportsForUser(UUID userId) {
        return weeklyReportRepository.findByUserIdOrderByReportWeekDesc(userId);
    }

    public Optional<WeeklyReport> getLatestReport(UUID userId) {
        return weeklyReportRepository.findFirstByUserIdOrderByReportWeekDesc(userId);
    }

    public Optional<WeeklyReport> getReport(UUID id) {
        return weeklyReportRepository.findById(id);
    }

    public Flux<String> generateWeeklyReportStream(UUID userId, LocalDate weekDate) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        LocalDate startDate = weekDate.minusDays(6);

        // Fetch data
        List<BehavioralEvent> events = eventRepository.findByUserIdAndEventDateBetween(userId, startDate, weekDate);
        List<EmotionVector> vectors = vectorRepository.findByUserIdAndJournalDateBetween(userId, startDate, weekDate);
        List<Correlation> correlations = correlationRepository.findByUserIdAndIsActiveTrue(userId);
        Optional<BehavioralArchetype> archetype = archetypeRepository.findByUserId(userId);

        // Determine AI provider from user settings (default to GROQ)
        boolean useOllama = user.getSettingsJson() != null && "ollama".equalsIgnoreCase((String) user.getSettingsJson().get("aiProvider"));
        ChatClient chatClient = useOllama ? ollamaChatClient : groqChatClient;

        String conversationId = userId.toString() + "-" + weekDate.toString();
        String promptContext = buildPromptContext(user, weekDate, events, vectors, correlations, archetype);

        StringBuilder fullContent = new StringBuilder();

        return chatClient.prompt()
                .user(promptContext)
                .advisors(MessageChatMemoryAdvisor.builder(chatMemory).build())
                .advisors(a -> a.param("chat_memory_conversation_id", conversationId))
                .stream()
                .content()
                .doOnNext(fullContent::append)
                .doOnComplete(() -> {
                    try {
                        // Deactivate old reports for the same week to avoid unique constraint violations
                        weeklyReportRepository.findByUserIdAndReportWeek(userId, weekDate).ifPresent(weeklyReportRepository::delete);

                        WeeklyReport report = WeeklyReport.builder()
                                .userId(userId)
                                .reportWeek(weekDate)
                                .contentText(fullContent.toString())
                                .build();

                        report = weeklyReportRepository.save(report);

                        // Generate PDF
                        String pdfPath = "d:/Resume Projects/MIRROR/reports/report-" + report.getId() + ".pdf";
                        File pdfFile = new File(pdfPath);
                        pdfFile.getParentFile().mkdirs();
                        
                        pdfGenerator.generateReportPdf(report, user, vectors, correlations, pdfFile);
                        report.setPdfPath(pdfPath);
                        weeklyReportRepository.save(report);

                        // Email attachment
                        boolean emailEnabled = user.getSettingsJson() != null && !Boolean.FALSE.equals(user.getSettingsJson().get("emailNotifications"));
                        if (emailEnabled) {
                            byte[] pdfBytes = Files.readAllBytes(Paths.get(pdfPath));
                            String subject = "Your MIRROR Weekly Behavioral Intelligence Report - " + weekDate;
                            String htmlContent = "<h3>Hello,</h3><p>Your weekly MIRROR intelligence report has been compiled and is attached as a PDF.</p><p>Please log in to your dashboard to view the interactive insights.</p>";
                            emailService.sendWeeklyReportEmail(user.getEmail(), subject, htmlContent, pdfBytes, "MIRROR-Weekly-Report-" + weekDate + ".pdf");
                        }
                    } catch (Exception e) {
                        System.err.println("Failed to post-process weekly report: " + e.getMessage());
                        e.printStackTrace();
                    }
                });
    }

    private String buildPromptContext(User user, LocalDate endDate, List<BehavioralEvent> events, List<EmotionVector> vectors, List<Correlation> correlations, Optional<BehavioralArchetype> archetypeOpt) {
        StringBuilder sb = new StringBuilder();
        sb.append("Compile a weekly intelligence report for user: ").append(user.getEmail()).append(" for the week ending ").append(endDate).append(".\n\n");

        sb.append("--- DATA FOR THE WEEK ---\n");
        sb.append("1. Average Emotional Scores (from journals, range 0.0 - 1.0):\n");
        if (vectors.isEmpty()) {
            sb.append("No journal entries written this week.\n");
        } else {
            double energy = 0, anxiety = 0, focus = 0, social = 0, optimism = 0;
            for (EmotionVector v : vectors) {
                energy += v.getEnergy();
                anxiety += v.getAnxiety();
                focus += v.getFocus();
                social += v.getSocialEngagement();
                optimism += v.getOptimism();
            }
            int n = vectors.size();
            sb.append(String.format("  - Energy: %.2f\n", energy / n));
            sb.append(String.format("  - Anxiety: %.2f\n", anxiety / n));
            sb.append(String.format("  - Focus: %.2f\n", focus / n));
            sb.append(String.format("  - Social Recharge: %.2f\n", social / n));
            sb.append(String.format("  - Optimism: %.2f\n", optimism / n));
        }

        sb.append("\n2. Passive Digital Footprint (Behavioral Telemetry):\n");
        if (events.isEmpty()) {
            sb.append("No passive metrics uploaded this week.\n");
        } else {
            // Group by SourceType and MetricKey and sum/average
            Map<String, Double> summary = new HashMap<>();
            for (BehavioralEvent e : events) {
                String key = e.getSourceType() + " - " + e.getMetricKey();
                summary.merge(key, e.getMetricValue(), Double::sum);
            }
            summary.forEach((k, v) -> sb.append("  - ").append(k).append(": ").append(String.format("%.2f", v)).append("\n"));
        }

        sb.append("\n3. Active Historical Correlations:\n");
        if (correlations.isEmpty()) {
            sb.append("No significant correlations detected yet.\n");
        } else {
            for (Correlation c : correlations) {
                sb.append(String.format("  - %s vs %s: r = %.2f, p-value = %.3f\n",
                        c.getSignalA().replace("::", " - "),
                        c.getSignalB().replace("::", " - "),
                        c.getPearsonR(),
                        c.getPValue()));
            }
        }

        sb.append("\n4. User Behavioral Archetype:\n");
        if (archetypeOpt.isPresent()) {
            BehavioralArchetype arch = archetypeOpt.get();
            sb.append(String.format("  - Chronotype Score (Morning vs Night): %.2f\n", arch.getChronotypeScore()));
            sb.append(String.format("  - Social Recharge Score (Introvert vs Extrovert): %.2f\n", arch.getSocialRechargeScore()));
            sb.append(String.format("  - Work Intensity Cycle (Streak Days): %.2f\n", arch.getWorkIntensityCycleDays()));
            sb.append("  - Stress Resilience Signature: ").append(arch.getStressSignatureJson()).append("\n");
        } else {
            sb.append("Archetype not yet compiled (requires 30 days of data).\n");
        }

        sb.append("\n--- INSTRUCTIONS FOR REPORT ---\n");
        sb.append("Write a detailed weekly report summarizing the user's behavioral trends. ");
        sb.append("Structure the report with the following clear markdown headings:\n");
        sb.append("## Executive Summary\nProvide a high-level overview of their emotional state and digital activity this week.\n\n");
        sb.append("## Key Insights & Behavioral Trends\nDetail how their passive behaviors (like screentime, music listening, or coding patterns) align with their emotions.\n\n");
        sb.append("## Watch-Outs & Recommendations\nIdentify any warning signs of burnout or stress based on active correlations, and provide one actionable tip.\n\n");
        sb.append("Keep the tone professional, evidence-based, compassionate, and analytical. Speak directly to the user (use 'you'). Avoid generic filler text.");

        return sb.toString();
    }
}