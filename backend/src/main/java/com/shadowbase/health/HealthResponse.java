package com.shadowbase.health;

import java.time.Instant;

public record HealthResponse(
        String status,
        String application,
        String message,
        Instant timestamp
) {
}