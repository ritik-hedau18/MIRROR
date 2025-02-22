package com.mirror.behavioral;

import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class BehavioralEventService {

    private final BehavioralEventRepository repository;
    private final JdbcTemplate jdbcTemplate;

    public BehavioralEventService(BehavioralEventRepository repository, JdbcTemplate jdbcTemplate) {
        this.repository = repository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public void saveEventsBatch(UUID userId, List<BehavioralEvent> events) {
        if (events.isEmpty()) return;

        // Set user ID on all events
        events.forEach(event -> event.setUserId(userId));

        String sql = "INSERT INTO behavioral_events (id, user_id, source_type, event_date, event_hour, metric_key, metric_value, created_at) " +
                "VALUES (gen_random_uuid(), ?, ?, ?, ?, ?, ?, NOW()) " +
                "ON CONFLICT (user_id, source_type, event_date, event_hour, metric_key) " +
                "DO UPDATE SET metric_value = EXCLUDED.metric_value";

        jdbcTemplate.batchUpdate(sql, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int i) throws SQLException {
                BehavioralEvent event = events.get(i);
                ps.setObject(1, event.getUserId());
                ps.setString(2, event.getSourceType());
                ps.setDate(3, java.sql.Date.valueOf(event.getEventDate()));
                ps.setInt(4, event.getEventHour());
                ps.setString(5, event.getMetricKey());
                ps.setDouble(6, event.getMetricValue());
            }

            @Override
            public int getBatchSize() {
                return events.size();
            }
        });
    }

    public List<BehavioralEvent> getEventsForUser(UUID userId) {
        return repository.findByUserId(userId);
    }

    public List<BehavioralEvent> getEventsForUserInPeriod(UUID userId, LocalDate start, LocalDate end) {
        return repository.findByUserIdAndEventDateBetween(userId, start, end);
    }
}
