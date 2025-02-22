package com.mirror.insight;

import com.mirror.behavioral.BehavioralEvent;
import com.mirror.behavioral.BehavioralEventRepository;
import com.mirror.correlation.Correlation;
import com.mirror.correlation.CorrelationRepository;
import com.mirror.user.User;
import com.mirror.user.UserRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class InsightCardService {

    private final InsightCardRepository insightCardRepository;
    private final CorrelationRepository correlationRepository;
    private final BehavioralEventRepository eventRepository;
    private final UserRepository userRepository;

    public InsightCardService(InsightCardRepository insightCardRepository,
                              CorrelationRepository correlationRepository,
                              BehavioralEventRepository eventRepository,
                              UserRepository userRepository) {
        this.insightCardRepository = insightCardRepository;
        this.correlationRepository = correlationRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    public List<InsightCard> getActiveInsights(UUID userId) {
        return insightCardRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId);
    }

    public List<InsightCard> getInsightHistory(UUID userId) {
        return insightCardRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional
    public void markAsRead(UUID insightId) {
        insightCardRepository.findById(insightId).ifPresent(card -> {
            card.setRead(true);
            insightCardRepository.save(card);
        });
    }

    // Scheduled for 7 AM daily
    @Scheduled(cron = "0 0 7 * * *")
    public void evaluateInsightsForAllUsers() {
        List<User> users = userRepository.findAll();
        for (User user : users) {
            try {
                evaluateInsightsForUser(user.getId());
            } catch (Exception e) {
                System.err.println("Failed to evaluate insights for user " + user.getId() + ": " + e.getMessage());
            }
        }
    }

    @Transactional
    public void evaluateInsightsForUser(UUID userId) {
        // Fetch all active significant correlations for the user
        List<Correlation> correlations = correlationRepository.findByUserIdAndIsActiveTrue(userId);
        
        LocalDate today = LocalDate.now();
        LocalDate twoDaysAgo = today.minusDays(2);
        
        // Load recent events (last 48 hours)
        List<BehavioralEvent> recentEvents = eventRepository.findByUserIdAndEventDateBetween(userId, twoDaysAgo, today);
        if (recentEvents.isEmpty() || correlations.isEmpty()) {
            return;
        }
        
        // Load user's historical events to compute average
        List<BehavioralEvent> allEvents = eventRepository.findByUserId(userId);
        
        // Compute historical averages for each signal (signalA)
        Map<String, Double> historicalAverages = new HashMap<>();
        Map<String, List<Double>> historicalValues = new HashMap<>();
        for (BehavioralEvent e : allEvents) {
            String signalKey = e.getSourceType() + "::" + e.getMetricKey();
            historicalValues.computeIfAbsent(signalKey, k -> new ArrayList<>()).add(e.getMetricValue());
        }
        for (Map.Entry<String, List<Double>> entry : historicalValues.entrySet()) {
            double sum = 0;
            for (double v : entry.getValue()) {
                sum += v;
            }
            historicalAverages.put(entry.getKey(), sum / entry.getValue().size());
        }

        // Compute average of recent events (last 48 hours)
        Map<String, Double> recentAverages = new HashMap<>();
        Map<String, List<Double>> recentValues = new HashMap<>();
        for (BehavioralEvent e : recentEvents) {
            String signalKey = e.getSourceType() + "::" + e.getMetricKey();
            recentValues.computeIfAbsent(signalKey, k -> new ArrayList<>()).add(e.getMetricValue());
        }
        for (Map.Entry<String, List<Double>> entry : recentValues.entrySet()) {
            double sum = 0;
            for (double v : entry.getValue()) {
                sum += v;
            }
            recentAverages.put(entry.getKey(), sum / entry.getValue().size());
        }

        // Clean existing active cards to prevent duplicated alert cards
        List<InsightCard> existingCards = insightCardRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId);

        // For each active correlation, check if the precursor is triggering
        for (Correlation c : correlations) {
            String precursorSignal = c.getSignalA(); // e.g. "SPOTIFY::late_night_sessions"
            String emotionSignal = c.getSignalB();    // e.g. "EMOTION::anxiety"
            
            Double histAvg = historicalAverages.get(precursorSignal);
            Double recAvg = recentAverages.get(precursorSignal);
            
            if (histAvg != null && recAvg != null && histAvg > 0.0) {
                boolean isTriggered = false;
                
                // Determine triggers:
                // Positive correlation with negative outcome (anxiety) -> trigger on precursor elevation
                // Negative correlation with positive outcome (focus, energy, etc) -> trigger on precursor reduction
                boolean isNegativeOutcome = emotionSignal.contains("anxiety");
                boolean isPositiveOutcome = emotionSignal.contains("focus") || emotionSignal.contains("energy") || emotionSignal.contains("optimism") || emotionSignal.contains("socialEngagement");
                
                if (c.getPearsonR() > 0) {
                    // Positive correlation: higher precursor -> higher outcome
                    if (recAvg > histAvg * 1.1) { // 10% elevation
                        isTriggered = true;
                    }
                } else {
                    // Negative correlation: higher precursor -> lower outcome
                    if (recAvg < histAvg * 0.9) { // 10% drop
                        isTriggered = true;
                    }
                }
                
                if (isTriggered) {
                    String title = "";
                    String severity = "INFO";
                    String description = "";
                    
                    String cleanPrecursor = precursorSignal.split("::")[1].replace("_", " ");
                    String cleanOutcome = emotionSignal.split("::")[1];
                    
                    if (isNegativeOutcome && c.getPearsonR() > 0) {
                        severity = "ALERT";
                        title = "Burnout Precursor Active: " + cleanPrecursor;
                        description = String.format("Your recent %s is elevated. Historically, this strongly correlates with an increase in your %s (r = %.2f, p = %.3f). Consider taking a step back.", 
                                cleanPrecursor, cleanOutcome, c.getPearsonR(), c.getPValue());
                    } else if (isPositiveOutcome && c.getPearsonR() < 0) {
                        severity = "WARNING";
                        title = "Emotional Watch-out: " + cleanPrecursor;
                        description = String.format("A drop in your recent %s is active. This historically correlates with a decline in your %s (r = %.2f, p = %.3f). Try focusing on your recovery routine.", 
                                cleanPrecursor, cleanOutcome, c.getPearsonR(), c.getPValue());
                    } else {
                        title = "Behavioral Insight: " + cleanPrecursor;
                        description = String.format("Your recent patterns in %s are triggering a known correlation with your %s (r = %.2f). Keep monitoring your daily logs.", 
                                cleanPrecursor, cleanOutcome, c.getPearsonR());
                    }
                    
                    // Remove existing card for this correlation to prevent duplicates
                    for (InsightCard card : existingCards) {
                        if (c.getId().equals(card.getCorrelationId())) {
                            insightCardRepository.delete(card);
                        }
                    }
                    
                    InsightCard card = InsightCard.builder()
                            .userId(userId)
                            .correlationId(c.getId())
                            .title(title)
                            .description(description)
                            .severity(severity)
                            .isRead(false)
                            .expiresAt(LocalDateTime.now().plusDays(3))
                            .build();
                    insightCardRepository.save(card);
                }
            }
        }
    }
}