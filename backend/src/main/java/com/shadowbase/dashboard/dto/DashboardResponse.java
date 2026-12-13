package com.shadowbase.dashboard.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record DashboardResponse(

        // Connection statistics
        long totalConnections,

        // Migration statistics
        long totalMigrations,
        long successfulMigrations,
        long failedMigrations,
        long draftMigrations,

        // Query statistics
        long totalQueries,
        long successfulQueries,
        long failedQueries,

        // Query performance
        double averageQueryExecutionTimeMs,
        long totalQueryExecutionTimeMs,

        // Recent activity
        List<RecentQuery> recentQueries,
        List<RecentMigration> recentMigrations

) {

    public record RecentQuery(
            UUID id,
            UUID connectionId,
            String queryText,
            String status,
            Long executionTimeMs,
            Long rowCount,
            LocalDateTime executedAt
    ) {
    }

    public record RecentMigration(
            UUID id,
            UUID connectionId,
            String name,
            String version,
            String status,
            Long executionTimeMs,
            LocalDateTime createdAt
    ) {
    }
}