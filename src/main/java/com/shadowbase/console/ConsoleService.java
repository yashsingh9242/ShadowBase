
package com.shadowbase.console;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Properties;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.shadowbase.connection.ConnectionRepository;
import com.shadowbase.connection.DatabaseConnection;
import com.shadowbase.connection.service.PasswordEncryptionService;
import com.shadowbase.console.dto.ConsoleRequest;
import com.shadowbase.console.dto.ConsoleResponse;

@Service
public class ConsoleService {

    private static final int MAX_ROWS = 500;
    private static final int QUERY_TIMEOUT_SECONDS = 30;

    private final ConnectionRepository connectionRepository;
    private final PasswordEncryptionService encryptionService;

    public ConsoleService(
            ConnectionRepository connectionRepository,
            PasswordEncryptionService encryptionService) {

        this.connectionRepository = connectionRepository;
        this.encryptionService = encryptionService;
    }

    // ==========================================
    // 1. EXECUTE SQL QUERY
    // ==========================================

    public ConsoleResponse executeQuery(ConsoleRequest request) {

        long startTime = System.currentTimeMillis();

        UUID connectionId = request.connectionId();
        String query = request.query().trim();

        if (query.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "SQL query cannot be empty"
            );
        }

        // Find saved database connection.

        DatabaseConnection database =
                connectionRepository.findById(connectionId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Database connection not found"
                                )
                        );

        try {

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

            properties.setProperty("connectTimeout", "5000");

            if ("MYSQL".equals(database.getDatabaseType())) {
                properties.setProperty("socketTimeout", "35000");
            }

            // Connect to external database.

            try (Connection connection =
                         DriverManager.getConnection(jdbcUrl, properties)) {

                try (Statement statement = connection.createStatement()) {

                    statement.setQueryTimeout(QUERY_TIMEOUT_SECONDS);
                    statement.setMaxRows(MAX_ROWS);

                    // Execute SQL.

                    boolean hasResultSet = statement.execute(query);

                    long executionTime =
                            System.currentTimeMillis() - startTime;

                    if (hasResultSet) {

                        try (ResultSet resultSet = statement.getResultSet()) {

                            return buildResultResponse(
                                    connectionId,
                                    query,
                                    resultSet,
                                    executionTime
                            );
                        }

                    } else {

                        int updateCount = statement.getUpdateCount();

                        return new ConsoleResponse(
                                connectionId,
                                query,
                                "SUCCESS",
                                List.of(),
                                List.of(),
                                0,
                                Math.max(updateCount, 0),
                                executionTime,
                                updateCount >= 0
                                        ? "SQL executed successfully. "
                                          + updateCount
                                          + " row(s) affected."
                                        : "SQL executed successfully.",
                                LocalDateTime.now()
                        );
                    }
                }
            }

        } catch (SQLException exception) {

            long executionTime =
                    System.currentTimeMillis() - startTime;

            return new ConsoleResponse(
                    connectionId,
                    query,
                    "FAILED",
                    List.of(),
                    List.of(),
                    0,
                    0,
                    executionTime,
                    safeErrorMessage(exception),
                    LocalDateTime.now()
            );

        } catch (Exception exception) {

            long executionTime =
                    System.currentTimeMillis() - startTime;

            return new ConsoleResponse(
                    connectionId,
                    query,
                    "FAILED",
                    List.of(),
                    List.of(),
                    0,
                    0,
                    executionTime,
                    "Unable to execute SQL. Check connection configuration.",
                    LocalDateTime.now()
            );
        }
    }

    // ==========================================
    // 2. BUILD RESULT RESPONSE
    // ==========================================

    private ConsoleResponse buildResultResponse(
            UUID connectionId,
            String query,
            ResultSet resultSet,
            long executionTime) throws SQLException {

        ResultSetMetaData metadata = resultSet.getMetaData();

        int columnCount = metadata.getColumnCount();

        List<String> columns = new ArrayList<>();

        for (int i = 1; i <= columnCount; i++) {
            columns.add(metadata.getColumnLabel(i));
        }

        List<Map<String, Object>> rows = new ArrayList<>();

        while (resultSet.next()) {

            Map<String, Object> row = new LinkedHashMap<>();

            for (int i = 1; i <= columnCount; i++) {

                String columnName = metadata.getColumnLabel(i);

                Object value = resultSet.getObject(i);

                row.put(columnName, value);
            }

            rows.add(row);
        }

        return new ConsoleResponse(
                connectionId,
                query,
                "SUCCESS",
                columns,
                rows,
                rows.size(),
                0,
                executionTime,
                rows.size() >= MAX_ROWS
                        ? "Query executed successfully. Results limited to "
                          + MAX_ROWS + " rows."
                        : "Query executed successfully.",
                LocalDateTime.now()
        );
    }

    // ==========================================
    // 3. BUILD JDBC URL
    // ==========================================

    private String buildJdbcUrl(DatabaseConnection database) {

        String host = database.getHost();
        int port = database.getPort();
        String databaseName = database.getDatabaseName();

        if (host == null || host.isBlank()
                || databaseName == null || databaseName.isBlank()
                || port < 1 || port > 65535) {

            throw new IllegalArgumentException(
                    "Invalid database connection configuration"
            );
        }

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
                            + "?connectTimeout=5000&socketTimeout=35000";

            default ->
                    throw new IllegalArgumentException(
                            "Unsupported database type"
                    );
        };
    }

    // ==========================================
    // 4. SAFE ERROR MESSAGE
    // ==========================================

    private String safeErrorMessage(SQLException exception) {

        String message = exception.getMessage();

        if (message == null || message.isBlank()) {
            return "SQL execution failed. Check your SQL statement.";
        }

        return message.length() > 1000
                ? message.substring(0, 1000)
                : message;
    }
}
