package com.shadowbase.api.replay;

import java.time.Instant;

/**
 * Kafka message representing one captured SQL statement.
 * The producer must send JSON using these property names.
 */
public record SqlReplayEvent(
        String eventId,
        String sql,
        Instant capturedAt
) {
    public SqlReplayEvent {
        if (eventId == null || eventId.isBlank()) {
            throw new IllegalArgumentException("eventId is required");
        }
        if (sql == null || sql.isBlank()) {
            throw new IllegalArgumentException("sql is required");
        }
    }
}
