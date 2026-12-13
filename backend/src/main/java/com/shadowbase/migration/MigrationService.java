
package com.shadowbase.migration;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Properties;
import java.util.UUID;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.shadowbase.connection.ConnectionRepository;
import com.shadowbase.connection.DatabaseConnection;
import com.shadowbase.connection.service.PasswordEncryptionService;
import com.shadowbase.migration.dto.MigrationRequest;
import com.shadowbase.migration.dto.MigrationResponse;

@Service
public class MigrationService {

    private final MigrationRepository migrationRepository;
    private final ConnectionRepository connectionRepository;
    private final PasswordEncryptionService encryptionService;

    public MigrationService(
            MigrationRepository migrationRepository,
            ConnectionRepository connectionRepository,
            PasswordEncryptionService encryptionService) {

        this.migrationRepository = migrationRepository;
        this.connectionRepository = connectionRepository;
        this.encryptionService = encryptionService;
    }

    // ==========================================
    // 1. CREATE MIGRATION
    // ==========================================

    public MigrationResponse createMigration(MigrationRequest request) {

        connectionRepository.findById(request.connectionId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Database connection not found"
                        )
                );

        if (migrationRepository.existsByConnectionIdAndVersion(
                request.connectionId(),
                request.version())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Migration version already exists for this connection"
            );
        }

        Migration migration = new Migration();

        migration.setConnectionId(request.connectionId());
        migration.setName(request.name());
        migration.setVersion(request.version());
        migration.setDescription(request.description());
        migration.setSqlScript(request.sqlScript());
        migration.setStatus("DRAFT");
        migration.setExecutionLogs("Migration created successfully.");

        Migration saved = migrationRepository.save(migration);

        return mapToResponse(saved);
    }

    // ==========================================
    // 2. GET ALL MIGRATIONS
    // ==========================================

    public List<MigrationResponse> getAllMigrations(UUID connectionId) {

        List<Migration> migrations;

        if (connectionId != null) {

            migrations = migrationRepository
                    .findByConnectionIdOrderByCreatedAtDesc(connectionId);

        } else {

            migrations = migrationRepository
                    .findAllByOrderByCreatedAtDesc();
        }

        return migrations.stream()
                .map(this::mapToResponse)
                .toList();
    }

    // ==========================================
    // 3. GET MIGRATION BY ID
    // ==========================================

    public MigrationResponse getMigration(UUID id) {

        Migration migration = findMigration(id);

        return mapToResponse(migration);
    }

    // ==========================================
    // 4. EXECUTE MIGRATION
    // ==========================================

    public MigrationResponse executeMigration(UUID id) {

        Migration migration = findMigration(id);

        if (!"DRAFT".equals(migration.getStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only draft migrations can be executed"
            );
        }

        DatabaseConnection databaseConnection =
                connectionRepository.findById(migration.getConnectionId())
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Database connection not found"
                                )
                        );

        // Update status before execution.

        migration.setStatus("RUNNING");
        migration.setExecutionLogs("Migration execution started.");
        migration.setErrorMessage(null);

        migrationRepository.saveAndFlush(migration);

        long startTime = System.currentTimeMillis();

        try {

            executeSqlScript(
                    databaseConnection,
                    migration.getSqlScript()
            );

            long duration = System.currentTimeMillis() - startTime;

            migration.setStatus("SUCCESS");
            migration.setExecutedAt(LocalDateTime.now());
            migration.setExecutionTimeMs(duration);

            migration.setExecutionLogs(
                    "Migration executed successfully. Duration: "
                            + duration + " ms."
            );

        } catch (Exception exception) {

            long duration = System.currentTimeMillis() - startTime;

            migration.setStatus("FAILED");
            migration.setExecutedAt(LocalDateTime.now());
            migration.setExecutionTimeMs(duration);

            String error = safeErrorMessage(exception);

            migration.setErrorMessage(error);

            migration.setExecutionLogs(
                    "Migration execution failed: " + error
            );
        }

        Migration updated = migrationRepository.save(migration);

        return mapToResponse(updated);
    }

    // ==========================================
    // 5. EXECUTE SQL ON EXTERNAL DATABASE
    // ==========================================

    private void executeSqlScript(
            DatabaseConnection database,
            String sqlScript) throws Exception {

        String jdbcUrl = buildJdbcUrl(database);

        Properties properties = new Properties();

        properties.setProperty(
                "user",
                database.getUsername()
        );

        properties.setProperty(
                "password",
                encryptionService.decrypt(
                        database.getEncryptedPassword()
                )
        );

        // Connection timeout is specified in milliseconds
        // for both supported JDBC drivers.

        properties.setProperty("connectTimeout", "5000");

        if ("MYSQL".equals(database.getDatabaseType())) {
            properties.setProperty("socketTimeout", "10000");
        }

        try (Connection externalConnection =
                     DriverManager.getConnection(jdbcUrl, properties)) {

            externalConnection.setAutoCommit(false);

            try {

                ByteArrayResource resource =
                        new ByteArrayResource(
                                sqlScript.getBytes(StandardCharsets.UTF_8)
                        );

                EncodedResource encodedResource =
                        new EncodedResource(
                                resource,
                                StandardCharsets.UTF_8
                        );

                ScriptUtils.executeSqlScript(
                        externalConnection,
                        encodedResource
                );

                externalConnection.commit();

            } catch (Exception exception) {

                try {
                    externalConnection.rollback();

                } catch (SQLException rollbackException) {

                    exception.addSuppressed(rollbackException);
                }

                throw exception;
            }
        }
    }

    // ==========================================
    // 6. BUILD JDBC URL
    // ==========================================

    private String buildJdbcUrl(DatabaseConnection database) {

        String host = database.getHost();
        int port = database.getPort();
        String databaseName = database.getDatabaseName();

        return switch (database.getDatabaseType()) {

            case "POSTGRESQL" ->
                    "jdbc:postgresql://"
                            + host + ":"
                            + port + "/"
                            + databaseName;

            case "MYSQL" ->
                    "jdbc:mysql://"
                            + host + ":"
                            + port + "/"
                            + databaseName
                            + "?connectTimeout=5000&socketTimeout=10000";

            default ->
                    throw new IllegalArgumentException(
                            "Unsupported database type: "
                                    + database.getDatabaseType()
                    );
        };
    }

    // ==========================================
    // 7. GET EXECUTION LOGS
    // ==========================================

    public String getExecutionLogs(UUID id) {

        Migration migration = findMigration(id);

        return migration.getExecutionLogs();
    }

    // ==========================================
    // 8. DELETE DRAFT MIGRATION
    // ==========================================

    public void deleteMigration(UUID id) {

        Migration migration = findMigration(id);

        if (!"DRAFT".equals(migration.getStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only draft migrations can be deleted"
            );
        }

        migrationRepository.delete(migration);
    }

    // ==========================================
    // 9. FIND MIGRATION
    // ==========================================

    private Migration findMigration(UUID id) {

        return migrationRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Migration not found"
                        )
                );
    }

    // ==========================================
    // 10. CONVERT ENTITY TO RESPONSE DTO
    // ==========================================

    private MigrationResponse mapToResponse(Migration migration) {

        return new MigrationResponse(
                migration.getId(),
                migration.getConnectionId(),
                migration.getName(),
                migration.getVersion(),
                migration.getDescription(),
                migration.getSqlScript(),
                migration.getStatus(),
                migration.getExecutionLogs(),
                migration.getErrorMessage(),
                migration.getCreatedAt(),
                migration.getExecutedAt(),
                migration.getExecutionTimeMs()
        );
    }

    // ==========================================
    // 11. SAFE ERROR MESSAGE
    // ==========================================

    private String safeErrorMessage(Exception exception) {

        String message = exception.getMessage();

        if (message == null || message.isBlank()) {

            return "Migration execution failed. Check server logs.";
        }

        return message.length() > 1000
                ? message.substring(0, 1000)
                : message;
    }
}
