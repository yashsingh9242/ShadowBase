
package com.shadowbase.query.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record QueryResponse(

        UUID id,

        UUID connectionId,

        String query,

        String status,

        List<String> columns,

        List<Map<String, Object>> rows,

        int rowCount,

        int updateCount,

        long executionTimeMs,

        String message,

        LocalDateTime executedAt

) {
}
