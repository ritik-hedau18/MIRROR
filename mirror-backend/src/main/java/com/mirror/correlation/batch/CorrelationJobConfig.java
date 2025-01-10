package com.mirror.correlation.batch;

import com.mirror.correlation.Correlation;
import com.mirror.correlation.CorrelationRepository;
import com.mirror.correlation.CorrelationService;
import com.mirror.user.User;
import jakarta.persistence.EntityManagerFactory;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.item.ItemProcessor;
import org.springframework.batch.item.ItemWriter;
import org.springframework.batch.item.database.JpaPagingItemReader;
import org.springframework.batch.item.database.builder.JpaPagingItemReaderBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.PlatformTransactionManager;

import java.util.ArrayList;
import java.util.List;

@Configuration
public class CorrelationJobConfig {

    private final JobRepository jobRepository;
    private final PlatformTransactionManager transactionManager;
    private final EntityManagerFactory entityManagerFactory;
    private final CorrelationService correlationService;
    private final CorrelationRepository correlationRepository;

    public CorrelationJobConfig(JobRepository jobRepository,
                                PlatformTransactionManager transactionManager,
                                EntityManagerFactory entityManagerFactory,
                                CorrelationService correlationService,
                                CorrelationRepository correlationRepository) {
        this.jobRepository = jobRepository;
        this.transactionManager = transactionManager;
        this.entityManagerFactory = entityManagerFactory;
        this.correlationService = correlationService;
        this.correlationRepository = correlationRepository;
    }

    @Bean
    public JpaPagingItemReader<User> userReader() {
        return new JpaPagingItemReaderBuilder<User>()
                .name("userReader")
                .entityManagerFactory(entityManagerFactory)
                .queryString("SELECT u FROM User u")
                .pageSize(50)
                .build();
    }

    @Bean
    public ItemProcessor<User, List<Correlation>> correlationProcessor() {
        return user -> {
            List<Correlation> allCorrelations = new ArrayList<>();
            // Run analysis for 7, 14, and 30 day windows
            allCorrelations.addAll(correlationService.runCorrelationAnalysis(user.getId(), 7));
            allCorrelations.addAll(correlationService.runCorrelationAnalysis(user.getId(), 14));
            allCorrelations.addAll(correlationService.runCorrelationAnalysis(user.getId(), 30));
            return allCorrelations;
        };
    }

    @Bean
    public ItemWriter<List<Correlation>> correlationWriter() {
        // Logs metrics since CorrelationService.runCorrelationAnalysis already persisted results
        return chunks -> {
            int count = 0;
            for (List<Correlation> list : chunks) {
                if (list != null) count += list.size();
            }
            System.out.println("Spring Batch: Analyzed and persisted " + count + " correlations in chunk.");
        };
    }

    @Bean
    public Step correlationStep() {
        return new StepBuilder("correlationStep", jobRepository)
                .<User, List<Correlation>>chunk(10, transactionManager)
                .reader(userReader())
                .processor(correlationProcessor())
                .writer(correlationWriter())
                .build();
    }

    @Bean
    public Job correlationJob() {
        return new JobBuilder("correlationJob", jobRepository)
                .start(correlationStep())
                .build();
    }
}
