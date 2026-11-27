
package com.shadowbase.migration.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record MigrationResponse(

        UUID id,

        UUID connectionId,

        String name,

        String version,

        String description,

        String sqlScript,

        String status,

        String executionLogs,

        String errorMessage,

        LocalDateTime createdAt,

        LocalDateTime executedAt,

        Long executionTimeMs

) {
}
