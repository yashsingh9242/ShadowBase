package com.shadowbase.query;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Properties;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.shadowbase.connection.ConnectionRepository;
import com.shadowbase.connection.DatabaseConnection;
import com.shadowbase.connection.service.PasswordEncryptionService;
import com.shadowbase.query.dto.QueryRequest;
import com.shadowbase.query.dto.QueryResponse;

@Service
public class QueryService {

    private static final int QUERY_TIMEOUT_SECONDS = 30;
    private static final int MAX_ROWS = 500;

    private final ConnectionRepository connectionRepository;
    private final QueryRepository queryRepository;
    private final PasswordEncryptionService encryptionService;

    public QueryService(
            ConnectionRepository connectionRepository,
            QueryRepository queryRepository,
            PasswordEncryptionService encryptionService
    ) {
        this.connectionRepository = connectionRepository;
        this.queryRepository = queryRepository;
        this.encryptionService = encryptionService;
    }

    // Execute SQL query

    public QueryResponse executeQuery(QueryRequest request) {

        if (request == null || request.connectionId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Connection ID is required"
            );
        }

        if (request.query() == null || request.query().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "SQL query cannot be empty"
            );
        }

        UUID connectionId = request.connectionId();
        String sql = request.query().trim();

        DatabaseConnection databaseConnection =
                connectionRepository.findById(connectionId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Database connection not found"
                                )
                        );

        long startTime = System.currentTimeMillis();

        List<String> columns = new ArrayList<>();
        List<Map<String, Object>> rows = new ArrayList<>();

        int rowCount = 0;
        int updateCount = 0;

        String status;
        String message;
        String errorMessage = null;

        try {
            String jdbcUrl = buildJdbcUrl(databaseConnection);

            String password = encryptionService.decrypt(
                    databaseConnection.getEncryptedPassword()
            );

            Properties properties = new Properties();
            properties.setProperty(
                    "user",
                    databaseConnection.getUsername()
            );
            properties.setProperty("password", password);

            try (
                    Connection connection =
                            DriverManager.getConnection(jdbcUrl, properties);

                    Statement statement = connection.createStatement()
            ) {

                statement.setQueryTimeout(QUERY_TIMEOUT_SECONDS);
                statement.setMaxRows(MAX_ROWS);

                boolean hasResultSet = statement.execute(sql);

                if (hasResultSet) {

                    try (ResultSet resultSet = statement.getResultSet()) {

                        ResultSetMetaData metadata =
                                resultSet.getMetaData();

                        int columnCount = metadata.getColumnCount();

                        for (int i = 1; i <= columnCount; i++) {
                            columns.add(metadata.getColumnLabel(i));
                        }

                        while (resultSet.next()) {

                            Map<String, Object> row =
                                    new LinkedHashMap<>();

                            for (int i = 1; i <= columnCount; i++) {

                                String columnName =
                                        metadata.getColumnLabel(i);

                                Object value = resultSet.getObject(i);

                                row.put(columnName, value);
                            }

                            rows.add(row);
                        }

                        rowCount = rows.size();
                    }

                } else {

                    int affectedRows = statement.getUpdateCount();

                    updateCount = Math.max(affectedRows, 0);
                }
            }

            status = "SUCCESS";

            if (rowCount > 0 || !columns.isEmpty()) {
                message = "Query executed successfully.";
            } else if (updateCount > 0) {
                message = "SQL executed successfully. "
                        + updateCount + " row(s) affected.";
            } else {
                message = "SQL executed successfully.";
            }

        } catch (SQLException exception) {

            status = "FAILED";
            errorMessage = safeErrorMessage(exception);
            message = errorMessage;

        } catch (Exception exception) {

            status = "FAILED";
            errorMessage =
                    "Unable to execute SQL. Check connection configuration.";
            message = errorMessage;
        }

        long executionTime =
                System.currentTimeMillis() - startTime;

        // Save query execution record

        QueryExecutionRecord record = new QueryExecutionRecord();

        record.setConnectionId(connectionId);
        record.setQueryText(sql);
        record.setStatus(status);
        record.setRowCount((long) rowCount);
        record.setUpdateCount((long) updateCount);
        record.setExecutionTimeMs(executionTime);
        record.setErrorMessage(errorMessage);

        QueryExecutionRecord savedRecord =
                queryRepository.save(record);

        return new QueryResponse(
                savedRecord.getId(),
                connectionId,
                sql,
                status,
                columns,
                rows,
                rowCount,
                updateCount,
                executionTime,
                message,
                savedRecord.getExecutedAt()
        );
    }

    // Get all query history or history for one connection

    public List<QueryResponse> getQueryHistory(UUID connectionId) {

        List<QueryExecutionRecord> records;

        if (connectionId != null) {

            records =
                    queryRepository
                            .findByConnectionIdOrderByExecutedAtDesc(
                                    connectionId
                            );

        } else {

            records =
                    queryRepository.findAllByOrderByExecutedAtDesc();
        }

        return records.stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Get one query history record

    public QueryResponse getQueryHistoryById(UUID id) {

        QueryExecutionRecord record =
                queryRepository.findById(id)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Query history record not found"
                                )
                        );

        return mapToResponse(record);
    }

    // Delete one query history record

    @Transactional
    public void deleteQueryHistory(UUID id) {

        QueryExecutionRecord record =
                queryRepository.findById(id)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Query history record not found"
                                )
                        );

        queryRepository.delete(record);
    }

    // Clear history for a connection

    @Transactional
    public void clearQueryHistory(UUID connectionId) {

        if (!connectionRepository.existsById(connectionId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Database connection not found"
            );
        }

        queryRepository.deleteByConnectionId(connectionId);
    }

    // Convert entity to response

    private QueryResponse mapToResponse(QueryExecutionRecord record) {

        String message;

        if ("SUCCESS".equalsIgnoreCase(record.getStatus())) {
            message = "Query executed successfully.";
        } else {
            message = record.getErrorMessage() != null
                    ? record.getErrorMessage()
                    : "SQL execution failed.";
        }

        return new QueryResponse(
                record.getId(),
                record.getConnectionId(),
                record.getQueryText(),
                record.getStatus(),
                List.of(),
                List.of(),
                record.getRowCount() != null
                        ? record.getRowCount().intValue()
                        : 0,
                record.getUpdateCount() != null
                        ? record.getUpdateCount().intValue()
                        : 0,
                record.getExecutionTimeMs() != null
                        ? record.getExecutionTimeMs()
                        : 0L,
                message,
                record.getExecutedAt()
        );
    }

    // Build JDBC URL

    private String buildJdbcUrl(DatabaseConnection connection) {

        String databaseType =
                connection.getDatabaseType().toUpperCase();

        String host = connection.getHost();
        Integer port = connection.getPort();
        String databaseName = connection.getDatabaseName();

        if (host == null || host.isBlank()
                || databaseName == null || databaseName.isBlank()
                || port == null || port < 1 || port > 65535) {

            throw new IllegalArgumentException(
                    "Invalid database connection configuration"
            );
        }

        return switch (databaseType) {

            case "POSTGRESQL" ->
                    "jdbc:postgresql://"
                            + host + ":" + port + "/"
                            + databaseName
                            + "?connectTimeout=5";

            case "MYSQL" ->
                    "jdbc:mysql://"
                            + host + ":" + port + "/"
                            + databaseName
                            + "?connectTimeout=5000&socketTimeout=35000";

            default ->
                    throw new IllegalArgumentException(
                            "Unsupported database type: " + databaseType
                    );
        };
    }

    // Return safe SQL error message

    private String safeErrorMessage(SQLException exception) {

        String message = exception.getMessage();

        if (message == null || message.isBlank()) {
            return "SQL execution failed. Check your SQL statement.";
        }

        if (message.length() > 1000) {
            return message.substring(0, 1000);
        }

        return message;
    }
}