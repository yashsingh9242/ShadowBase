package com.shadowbase.health;

import java.time.Instant;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class HealthService {

    private final JdbcTemplate jdbcTemplate;

    public HealthService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public HealthResponse checkBackend() {
        return new HealthResponse(
                "UP",
                "ShadowBase",
                "Backend is running successfully",
                Instant.now()
        );
    }

    public HealthResponse checkDatabase() {
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);

            return new HealthResponse(
                    "UP",
                    "ShadowBase",
                    "Internal PostgreSQL database is connected",
                    Instant.now()
            );

        } catch (Exception exception) {
            return new HealthResponse(
                    "DOWN",
                    "ShadowBase",
                    "Internal database connection failed",
                    Instant.now()
            );
        }
    }
}