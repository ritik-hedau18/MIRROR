package com.mirror.correlation;

import com.mirror.behavioral.BehavioralEvent;
import com.mirror.behavioral.BehavioralEventRepository;
import com.mirror.journal.EmotionVector;
import com.mirror.journal.EmotionVectorRepository;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
public class CorrelationService {

    private final BehavioralEventRepository eventRepository;
    private final EmotionVectorRepository vectorRepository;
    private final CorrelationRepository correlationRepository;
    private final PearsonCalculator pearsonCalculator;
    private final RedisTemplate<String, Object> redisTemplate;

    public CorrelationService(BehavioralEventRepository eventRepository,
                              EmotionVectorRepository vectorRepository,
                              CorrelationRepository correlationRepository,
                              PearsonCalculator pearsonCalculator,
                              RedisTemplate<String, Object> redisTemplate) {
        this.eventRepository = eventRepository;
        this.vectorRepository = vectorRepository;
        this.correlationRepository = correlationRepository;
        this.pearsonCalculator = pearsonCalculator;
        this.redisTemplate = redisTemplate;
    }

    public List<Correlation> getActiveCorrelations(UUID userId) {
        String cacheKey = "correlations::" + userId.toString();
        
        // Try loading from Redis Cache first
        try {
            @SuppressWarnings("unchecked")
            List<Correlation> cached = (List<Correlation>) redisTemplate.opsForValue().get(cacheKey);
            if (cached != null) {
                return cached;
            }
        } catch (Exception e) {
            System.err.println("Failed to read correlations cache: " + e.getMessage());
        }

        List<Correlation> dbList = correlationRepository.findByUserIdAndIsActiveTrue(userId);
        
        // Cache in Redis for 7 days
        try {
            redisTemplate.opsForValue().set(cacheKey, dbList, 7, TimeUnit.DAYS);
        } catch (Exception e) {
            System.err.println("Failed to write correlations cache: " + e.getMessage());
        }

        return dbList;
    }

    @Transactional
    public List<Correlation> runCorrelationAnalysis(UUID userId, int windowDays) {
        LocalDate endDate = LocalDate.now();
        LocalDate startDate = endDate.minusDays(windowDays - 1);

        // Fetch behavioral and emotional logs
        List<BehavioralEvent> events = eventRepository.findByUserIdAndEventDateBetween(userId, startDate, endDate);
        List<EmotionVector> vectors = vectorRepository.findByUserIdAndJournalDateBetween(userId, startDate, endDate);

        // Check if data density is at least 60%
        long daysDiff = ChronoUnit.DAYS.between(startDate, endDate) + 1;
        long journalCount = vectors.stream().map(EmotionVector::getJournalDate).distinct().count();
        double dataDensity = (double) journalCount / daysDiff;

        if (dataDensity < 0.60 || events.isEmpty() || vectors.isEmpty()) {
            System.out.println("Skipping correlation for user " + userId + " due to low data density (" + (dataDensity * 100) + "%)");
            return Collections.emptyList();
        }

        // 1. Group behavioral metrics by key and date
        Map<String, Map<LocalDate, Double>> behavioralSeries = new HashMap<>();
        events.forEach(e -> {
            behavioralSeries
                .computeIfAbsent(e.getSourceType() + "::" + e.getMetricKey(), k -> new HashMap<>())
                .merge(e.getEventDate(), e.getMetricValue(), Double::sum); // Sum hourly values to daily
        });

        // 2. Map emotional values by dimension
        Map<String, Map<LocalDate, Double>> emotionalSeries = new HashMap<>();
        emotionalSeries.put("EMOTION::energy", new HashMap<>());
        emotionalSeries.put("EMOTION::anxiety", new HashMap<>());
        emotionalSeries.put("EMOTION::focus", new HashMap<>());
        emotionalSeries.put("EMOTION::socialEngagement", new HashMap<>());
        emotionalSeries.put("EMOTION::optimism", new HashMap<>());

        vectors.forEach(v -> {
            emotionalSeries.get("EMOTION::energy").put(v.getJournalDate(), v.getEnergy());
            emotionalSeries.get("EMOTION::anxiety").put(v.getJournalDate(), v.getAnxiety());
            emotionalSeries.get("EMOTION::focus").put(v.getJournalDate(), v.getFocus());
            emotionalSeries.get("EMOTION::socialEngagement").put(v.getJournalDate(), v.getSocialEngagement());
            emotionalSeries.get("EMOTION::optimism").put(v.getJournalDate(), v.getOptimism());
        });

        List<Correlation> results = new ArrayList<>();

        // 3. Perform pairwise correlations between each behavioral metric and each emotion dimension
        for (Map.Entry<String, Map<LocalDate, Double>> bEntry : behavioralSeries.entrySet()) {
            String bKey = bEntry.getKey();
            Map<LocalDate, Double> bMap = bEntry.getValue();

            // Handle missing data: build aligned arrays
            double[] bArray = buildAlignedAndInterpolatedArray(bMap, startDate, endDate);

            for (Map.Entry<String, Map<LocalDate, Double>> eEntry : emotionalSeries.entrySet()) {
                String eKey = eEntry.getKey();
                Map<LocalDate, Double> eMap = eEntry.getValue();

                double[] eArray = buildAlignedAndInterpolatedArray(eMap, startDate, endDate);

                // Run correlation
                PearsonCalculator.CorrelationResult calculation = pearsonCalculator.calculate(bArray, eArray);
                
                if (calculation.isValid) {
                    // Cutoff: r > 0.4 or r < -0.4, and p < 0.05
                    boolean significant = Math.abs(calculation.r) >= 0.4 && calculation.pValue < 0.05;

                    Correlation corr = Correlation.builder()
                            .userId(userId)
                            .signalA(bKey)
                            .signalB(eKey)
                            .pearsonR(calculation.r)
                            .pValue(calculation.pValue)
                            .windowDays(windowDays)
                            .lagDays(0) // 0-lag correlation
                            .isSignificant(significant)
                            .isActive(true)
                            .build();

                    if (significant) {
                        results.add(corr);
                    }
                }
            }
        }

        // Deactivate old active correlations in DB for this window size
        correlationRepository.deactivateOldCorrelations(userId, windowDays);

        // Save new significant ones
        if (!results.isEmpty()) {
            correlationRepository.saveAll(results);
        }

        // Evict Redis Cache
        try {
            redisTemplate.delete("correlations::" + userId.toString());
        } catch (Exception e) {
            System.err.println("Failed to evict correlations cache: " + e.getMessage());
        }

        return results;
    }

    private double[] buildAlignedAndInterpolatedArray(Map<LocalDate, Double> series, LocalDate start, LocalDate end) {
        int length = (int) ChronoUnit.DAYS.between(start, end) + 1;
        double[] output = new double[length];
        
        // Step 1: Copy values and mark gaps with null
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

        // Step 2: Linear interpolation for small gaps (<= 2 days), rolling average for larger gaps
        for (int i = 0; i < length; i++) {
            if (temp[i] != null) {
                output[i] = temp[i];
            } else {
                // Find nearest neighbors for interpolation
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
                    // Linear interpolation: y = y0 + (x - x0) * (y1 - y0) / (x1 - x0)
                    double y0 = temp[prevIdx];
                    double y1 = temp[nextIdx];
                    output[i] = y0 + (double) (i - prevIdx) * (y1 - y0) / (nextIdx - prevIdx);
                } else {
                    // Use general series average
                    output[i] = average;
                }
            }
        }

        return output;
    }
}

// minor tweak: update verification rules and configs
