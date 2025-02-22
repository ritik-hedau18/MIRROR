package com.mirror.archetype;

import com.mirror.behavioral.BehavioralEvent;
import com.mirror.behavioral.BehavioralEventRepository;
import com.mirror.correlation.PearsonCalculator;
import com.mirror.journal.EmotionVector;
import com.mirror.journal.EmotionVectorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ArchetypeService {

    private final BehavioralEventRepository eventRepository;
    private final EmotionVectorRepository vectorRepository;
    private final ArchetypeRepository archetypeRepository;
    private final PearsonCalculator pearsonCalculator;

    public ArchetypeService(BehavioralEventRepository eventRepository,
                            EmotionVectorRepository vectorRepository,
                            ArchetypeRepository archetypeRepository,
                            PearsonCalculator pearsonCalculator) {
        this.eventRepository = eventRepository;
        this.vectorRepository = vectorRepository;
        this.archetypeRepository = archetypeRepository;
        this.pearsonCalculator = pearsonCalculator;
    }

    public Optional<BehavioralArchetype> getArchetype(UUID userId) {
        return archetypeRepository.findByUserId(userId);
    }

    @Transactional
    public BehavioralArchetype calculateAndSaveArchetype(UUID userId) {
        LocalDate endDate = LocalDate.now();
        LocalDate startDate = endDate.minusDays(29); // 30-day window

        List<BehavioralEvent> events = eventRepository.findByUserIdAndEventDateBetween(userId, startDate, endDate);
        List<EmotionVector> vectors = vectorRepository.findByUserIdAndJournalDateBetween(userId, startDate, endDate);

        double chronotypeScore = calculateChronotypeScore(events);
        double socialRechargeScore = calculateSocialRechargeScore(events, vectors, startDate, endDate);
        double workIntensityCycleDays = calculateWorkIntensityCycle(events, startDate, endDate);
        Map<String, Object> stressSignature = calculateStressSignature(events, vectors, startDate, endDate);

        // Find existing archetype or create a new one
        BehavioralArchetype archetype = archetypeRepository.findByUserId(userId)
                .orElse(BehavioralArchetype.builder().userId(userId).build());

        archetype.setChronotypeScore(chronotypeScore);
        archetype.setSocialRechargeScore(socialRechargeScore);
        archetype.setWorkIntensityCycleDays(workIntensityCycleDays);
        archetype.setStressSignatureJson(stressSignature);

        return archetypeRepository.save(archetype);
    }

    private double calculateChronotypeScore(List<BehavioralEvent> events) {
        // Filter GITHUB commits and SPOTIFY listening
        List<BehavioralEvent> relevantEvents = events.stream()
                .filter(e -> ("GITHUB".equals(e.getSourceType()) && "commits".equals(e.getMetricKey())) ||
                             ("SPOTIFY".equals(e.getSourceType()) && "listening_minutes".equals(e.getMetricKey())))
                .collect(Collectors.toList());

        if (relevantEvents.isEmpty()) {
            return 50.0; // Default center
        }

        double morningSum = 0;
        double eveningSum = 0;

        for (BehavioralEvent e : relevantEvents) {
            int hour = e.getEventHour();
            double val = e.getMetricValue();
            
            // Morning: 5 AM to 12 PM (inclusive)
            if (hour >= 5 && hour <= 12) {
                morningSum += val;
            }
            // Night/Evening: 6 PM to 4 AM (inclusive)
            else if (hour >= 18 || hour <= 4) {
                eveningSum += val;
            }
        }

        double total = morningSum + eveningSum;
        if (total == 0) {
            return 50.0;
        }

        // Chronotype score = (Morning / Total) * 100.0
        // High score = Morning Lark, Low score = Night Owl
        return Math.round((morningSum / total) * 100.0 * 10.0) / 10.0;
    }

    private double calculateSocialRechargeScore(List<BehavioralEvent> events, List<EmotionVector> vectors, LocalDate start, LocalDate end) {
        if (vectors.isEmpty() || events.isEmpty()) {
            return 50.0;
        }

        // Aggregate daily WhatsApp message activity (sent + received)
        Map<LocalDate, Double> dailySocialActivity = events.stream()
                .filter(e -> "WHATSAPP".equals(e.getSourceType()) && 
                             ("msg_sent".equals(e.getMetricKey()) || "msg_received".equals(e.getMetricKey())))
                .collect(Collectors.groupingBy(
                        BehavioralEvent::getEventDate,
                        Collectors.summingDouble(BehavioralEvent::getMetricValue)
                ));

        if (dailySocialActivity.isEmpty()) {
            return 50.0;
        }

        // Daily social engagement emotion vector
        Map<LocalDate, Double> dailySocialEngagement = vectors.stream()
                .collect(Collectors.toMap(
                        EmotionVector::getJournalDate,
                        EmotionVector::getSocialEngagement,
                        (v1, v2) -> v1 // keep first in case of duplicate dates
                ));

        double[] x = buildAlignedAndInterpolatedArray(dailySocialActivity, start, end);
        double[] y = buildAlignedAndInterpolatedArray(dailySocialEngagement, start, end);

        PearsonCalculator.CorrelationResult result = pearsonCalculator.calculate(x, y);
        if (result.isValid) {
            // Map r from [-1, 1] to [0, 100]
            double score = (result.r + 1.0) * 50.0;
            return Math.round(score * 10.0) / 10.0;
        }

        return 50.0;
    }

    private double calculateWorkIntensityCycle(List<BehavioralEvent> events, LocalDate start, LocalDate end) {
        if (events.isEmpty()) {
            return 5.0; // Standard 5-day cycle
        }

        // Set of active dates (dates where there is coding/productivity or any activity)
        Set<LocalDate> activeDates = events.stream()
                .filter(e -> ("GITHUB".equals(e.getSourceType())) || 
                             ("SCREEN_TIME".equals(e.getSourceType()) && "productivity_minutes".equals(e.getMetricKey())))
                .map(BehavioralEvent::getEventDate)
                .collect(Collectors.toSet());

        if (activeDates.isEmpty()) {
            return 5.0;
        }

        int length = (int) ChronoUnit.DAYS.between(start, end) + 1;
        List<Integer> streaks = new ArrayList<>();
        int currentStreak = 0;

        for (int i = 0; i < length; i++) {
            LocalDate date = start.plusDays(i);
            if (activeDates.contains(date)) {
                currentStreak++;
            } else {
                if (currentStreak > 0) {
                    streaks.add(currentStreak);
                    currentStreak = 0;
                }
            }
        }
        if (currentStreak > 0) {
            streaks.add(currentStreak);
        }

        if (streaks.isEmpty()) {
            return 5.0;
        }

        double sum = 0;
        for (int streak : streaks) {
            sum += streak;
        }

        double avgStreak = sum / streaks.size();
        return Math.round(avgStreak * 10.0) / 10.0;
    }

    private Map<String, Object> calculateStressSignature(List<BehavioralEvent> events, List<EmotionVector> vectors, LocalDate start, LocalDate end) {
        Map<String, Object> signature = new HashMap<>();
        List<Map<String, Object>> indicators = new ArrayList<>();

        if (vectors.isEmpty() || events.isEmpty()) {
            signature.put("indicators", indicators);
            return signature;
        }

        // Group daily behavioral metric values
        Map<String, Map<LocalDate, Double>> dailyMetrics = new HashMap<>();
        events.forEach(e -> {
            String fullKey = e.getSourceType() + "::" + e.getMetricKey();
            dailyMetrics
                    .computeIfAbsent(fullKey, k -> new HashMap<>())
                    .merge(e.getEventDate(), e.getMetricValue(), Double::sum);
        });

        // Daily anxiety scores
        Map<LocalDate, Double> dailyAnxiety = vectors.stream()
                .collect(Collectors.toMap(
                        EmotionVector::getJournalDate,
                        EmotionVector::getAnxiety,
                        (v1, v2) -> v1
                ));

        double[] anxietyArray = buildAlignedAndInterpolatedArray(dailyAnxiety, start, end);

        for (Map.Entry<String, Map<LocalDate, Double>> entry : dailyMetrics.entrySet()) {
            String metricKey = entry.getKey();
            double[] metricArray = buildAlignedAndInterpolatedArray(entry.getValue(), start, end);

            PearsonCalculator.CorrelationResult result = pearsonCalculator.calculate(metricArray, anxietyArray);
            if (result.isValid && result.r >= 0.20) { // Positive correlation with anxiety
                Map<String, Object> indicator = new HashMap<>();
                indicator.put("metric", metricKey);
                indicator.put("correlation", Math.round(result.r * 100.0) / 100.0);
                indicator.put("pValue", Math.round(result.pValue * 1000.0) / 1000.0);
                indicators.add(indicator);
            }
        }

        // Sort indicators by correlation coefficient descending
        indicators.sort((a, b) -> Double.compare((Double) b.get("correlation"), (Double) a.get("correlation")));

        // Take top 4 indicators
        if (indicators.size() > 4) {
            indicators = indicators.subList(0, 4);
        }

        signature.put("indicators", indicators);
        return signature;
    }

    private double[] buildAlignedAndInterpolatedArray(Map<LocalDate, Double> series, LocalDate start, LocalDate end) {
        int length = (int) ChronoUnit.DAYS.between(start, end) + 1;
        double[] output = new double[length];
        Double[] temp = new Double[length];
        double sum = 0;
        int count = 0;

        for (int i = 0; i < length; i++) {
            LocalDate date = start.plusDays(i);
            Double val = series.get(date);
            temp[i] = val;
            if (val != null) {
                sum += val;
                count++;
            }
        }

        double average = count > 0 ? sum / count : 0.0;

        for (int i = 0; i < length; i++) {
            if (temp[i] != null) {
                output[i] = temp[i];
            } else {
                int prevIdx = -1;
                for (int j = i - 1; j >= 0; j--) {
                    if (temp[j] != null) {
                        prevIdx = j;
                        break;
                    }
                }

                int nextIdx = -1;
                for (int j = i + 1; j < length; j++) {
                    if (temp[j] != null) {
                        nextIdx = j;
                        break;
                    }
                }

                if (prevIdx != -1 && nextIdx != -1 && (nextIdx - prevIdx - 1) <= 2) {
                    double y0 = temp[prevIdx];
                    double y1 = temp[nextIdx];
                    output[i] = y0 + (double) (i - prevIdx) * (y1 - y0) / (nextIdx - prevIdx);
                } else {
                    output[i] = average;
                }
            }
        }

        return output;
    }
}
