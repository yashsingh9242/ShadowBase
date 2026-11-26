package com.shadowbase.dashboard;

import com.shadowbase.connection.ConnectionRepository;
import com.shadowbase.dashboard.dto.DashboardResponse;
import com.shadowbase.history.HistoryRepository;
import com.shadowbase.history.QueryExecutionHistory;
import com.shadowbase.migration.Migration;
import com.shadowbase.migration.MigrationRepository;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class DashboardService {

    private static final int RECENT_ITEMS_LIMIT = 5;

    private final ConnectionRepository connectionRepository;
    private final MigrationRepository migrationRepository;
    private final HistoryRepository historyRepository;

    public DashboardService(
            ConnectionRepository connectionRepository,
            MigrationRepository migrationRepository,
            HistoryRepository historyRepository
    ) {
        this.connectionRepository = connectionRepository;
        this.migrationRepository = migrationRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard() {

        // ---------------------------------
        // 1. Connection statistics
        // ---------------------------------

        long totalConnections = connectionRepository.count();


        // ---------------------------------
        // 2. Migration statistics
        // ---------------------------------

        List<Migration> migrations = migrationRepository.findAll();

        long totalMigrations = migrations.size();

        long successfulMigrations = migrations.stream()
                .filter(migration -> isStatus(migration.getStatus(), "SUCCESS"))
                .count();

        long failedMigrations = migrations.stream()
                .filter(migration -> isStatus(migration.getStatus(), "FAILED"))
                .count();

        long draftMigrations = migrations.stream()
                .filter(migration -> isStatus(migration.getStatus(), "DRAFT"))
                .count();


        // ---------------------------------
        // 3. Query history statistics
        // ---------------------------------

        List<QueryExecutionHistory> queries = historyRepository.findAll();

        long totalQueries = queries.size();

        long successfulQueries = queries.stream()
                .filter(query -> isStatus(query.getStatus(), "SUCCESS"))
                .count();

        long failedQueries = queries.stream()
                .filter(query -> isStatus(query.getStatus(), "FAILED"))
                .count();


        // ---------------------------------
        // 4. Query execution performance
        // ---------------------------------

        long totalQueryExecutionTimeMs = queries.stream()
                .map(QueryExecutionHistory::getExecutionTimeMs)
                .filter(time -> time != null && time >= 0)
                .mapToLong(Long::longValue)
                .sum();

        long queriesWithExecutionTime = queries.stream()
                .filter(query -> query.getExecutionTimeMs() != null
                        && query.getExecutionTimeMs() >= 0)
                .count();

        double averageQueryExecutionTimeMs =
                queriesWithExecutionTime == 0
                        ? 0.0
                        : (double) totalQueryExecutionTimeMs
                                / queriesWithExecutionTime;


        // ---------------------------------
        // 5. Recent queries
        // ---------------------------------

        List<DashboardResponse.RecentQuery> recentQueries =
                historyRepository.findAll(
                        PageRequest.of(
                                0,
                                RECENT_ITEMS_LIMIT,
                                Sort.by(Sort.Direction.DESC, "executedAt")
                        )
                ).getContent()
                .stream()
                .map(query -> new DashboardResponse.RecentQuery(
                        query.getId(),
                        query.getConnectionId(),
                        query.getQueryText(),
                        query.getStatus(),
                        query.getExecutionTimeMs(),
                        query.getRowCount(),
                        query.getExecutedAt()
                ))
                .toList();


        // ---------------------------------
        // 6. Recent migrations
        // ---------------------------------

        List<DashboardResponse.RecentMigration> recentMigrations =
                migrationRepository.findAll(
                        PageRequest.of(
                                0,
                                RECENT_ITEMS_LIMIT,
                                Sort.by(Sort.Direction.DESC, "createdAt")
                        )
                ).getContent()
                .stream()
                .map(migration -> new DashboardResponse.RecentMigration(
                        migration.getId(),
                        migration.getConnectionId(),
                        migration.getName(),
                        migration.getVersion(),
                        migration.getStatus(),
                        migration.getExecutionTimeMs(),
                        migration.getCreatedAt()
                ))
                .toList();


        // ---------------------------------
        // 7. Build dashboard response
        // ---------------------------------

        return new DashboardResponse(
                totalConnections,
                totalMigrations,
                successfulMigrations,
                failedMigrations,
                draftMigrations,
                totalQueries,
                successfulQueries,
                failedQueries,
                averageQueryExecutionTimeMs,
                totalQueryExecutionTimeMs,
                recentQueries,
                recentMigrations
        );
    }

    private boolean isStatus(String actualStatus, String expectedStatus) {

        return actualStatus != null
                && actualStatus.trim().toUpperCase(Locale.ROOT)
                        .equals(expectedStatus);
    }
}