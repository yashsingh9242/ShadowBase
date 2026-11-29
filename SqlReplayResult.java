package com.shadowbase.api.replay;

import java.time.Instant;

/**
 * Outcome returned by the replay service and written to application logs.
 */
public record SqlReplayResult(
        String eventId,
        String status,
        int affectedRows,
        long elapsedMillis,
        Instant completedAt,
        String errorCode,
        String errorMessage
) {
    public static SqlReplayResult success(
            String eventId, int affectedRows, long elapsedMillis) {
        return new SqlReplayResult(
                eventId, "SUCCESS", affectedRows, elapsedMillis,
                Instant.now(), null, null);
    }

    public static SqlReplayResult failure(
            String eventId, long elapsedMillis,
            String errorCode, String errorMessage) {
        return new SqlReplayResult(
                eventId, "FAILED", 0, elapsedMillis,
                Instant.now(), errorCode, errorMessage);
    }
}
