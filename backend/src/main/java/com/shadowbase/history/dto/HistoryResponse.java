package com.shadowbase.history.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record HistoryResponse(
        UUID id,
        UUID connectionId,
        String queryText,
        String status,
        Long rowCount,
        Long updateCount,
        Long executionTimeMs,
        String errorMessage,
        LocalDateTime executedAt
) {
}