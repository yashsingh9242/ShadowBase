package com.shadowbase.connection.service;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.Properties;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shadowbase.connection.ConnectionRepository;
import com.shadowbase.connection.DatabaseConnection;
import com.shadowbase.connection.dto.ConnectionRequest;
import com.shadowbase.connection.dto.ConnectionResponse;
import com.shadowbase.connection.dto.ConnectionTestResponse;

import jakarta.persistence.EntityNotFoundException;

@Service
public class ConnectionService {

    private final ConnectionRepository repository;

    private final PasswordEncryptionService encryptionService;

    public ConnectionService(
            ConnectionRepository repository,
            PasswordEncryptionService encryptionService) {

        this.repository = repository;
        this.encryptionService = encryptionService;
    }

    @Transactional
    public ConnectionResponse createConnection(
            ConnectionRequest request) {

        if (repository.existsByName(request.name())) {
            throw new IllegalArgumentException(
                    "Connection name already exists"
            );
        }

        String databaseType = request.databaseType().toUpperCase();

        validateHost(request.host());

        DatabaseConnection connection = new DatabaseConnection();

        connection.setName(request.name());
        connection.setDatabaseType(databaseType);
        connection.setHost(request.host());
        connection.setPort(request.port());
        connection.setDatabaseName(request.databaseName());
        connection.setUsername(request.username());

        connection.setEncryptedPassword(
                encryptionService.encrypt(request.password())
        );

        DatabaseConnection saved = repository.save(connection);

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ConnectionResponse> getAllConnections() {

        return repository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ConnectionResponse getConnection(UUID id) {

        DatabaseConnection connection = findConnection(id);

        return mapToResponse(connection);
    }

    @Transactional
    public void deleteConnection(UUID id) {

        DatabaseConnection connection = findConnection(id);

        repository.delete(connection);
    }

    @Transactional(readOnly = true)
    public ConnectionTestResponse testConnection(UUID id) {

        DatabaseConnection connection = findConnection(id);

        String url = buildJdbcUrl(connection);

        Properties properties = new Properties();

        properties.setProperty("user", connection.getUsername());

        properties.setProperty(
                "password",
                encryptionService.decrypt(
                        connection.getEncryptedPassword()
                )
        );

        properties.setProperty("connectTimeout", "5");

        try (Connection externalConnection =
                     DriverManager.getConnection(url, properties)) {

            if (!externalConnection.isValid(5)) {
                throw new SQLException("Database validation failed");
            }

            return new ConnectionTestResponse(
                    id,
                    "SUCCESS",
                    "Database connection established successfully",
                    Instant.now()
            );

        } catch (Exception exception) {

            return new ConnectionTestResponse(
                    id,
                    "FAILED",
                    "Unable to connect to the external database. Check its host, port, credentials and network access.",
                    Instant.now()
            );
        }
    }

    private DatabaseConnection findConnection(UUID id) {

        return repository.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Connection not found: " + id
                        )
                );
    }

    private String buildJdbcUrl(DatabaseConnection connection) {

        String host = connection.getHost();
        int port = connection.getPort();
        String database = connection.getDatabaseName();

        return switch (connection.getDatabaseType()) {

            case "POSTGRESQL" ->
                    "jdbc:postgresql://" + host + ":" + port
                            + "/" + database
                            + "?connectTimeout=5";

            case "MYSQL" ->
                    "jdbc:mysql://" + host + ":" + port
                            + "/" + database
                            + "?connectTimeout=5000";

            default ->
                    throw new IllegalArgumentException(
                            "Unsupported database type"
                    );
        };
    }

    private void validateHost(String host) {

        if (!host.matches("[a-zA-Z0-9.-]+")
                || host.contains("..")) {

            throw new IllegalArgumentException(
                    "Invalid database host"
            );
        }
    }

    private ConnectionResponse mapToResponse(
            DatabaseConnection connection) {

        return new ConnectionResponse(
                connection.getId(),
                connection.getName(),
                connection.getDatabaseType(),
                connection.getHost(),
                connection.getPort(),
                connection.getDatabaseName(),
                connection.getUsername(),
                connection.getCreatedAt()
        );
    }
}