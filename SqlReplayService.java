package com.shadowbase.api.replay;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import net.sf.jsqlparser.parser.CCJSqlParserUtil;
import net.sf.jsqlparser.statement.Statements;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Validates captured SQL, executes it on the configured Shadow Database,
 * and reports a stable success/failure result.
 */
@Service
public class SqlReplayService {

    private static final Logger log =
            LoggerFactory.getLogger(SqlReplayService.class);

    private final JdbcTemplate jdbcTemplate;

    public SqlReplayService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public SqlReplayResult replay(SqlReplayEvent event) {
        long started = System.nanoTime();
        try {
            validateSql(event.sql());
            int affectedRows = jdbcTemplate.execute(
                    (ConnectionCallback<Integer>) connection ->
                            executeStatement(connection, event.sql()));
            long elapsed = elapsedMillis(started);
            log.info("SQL replay succeeded eventId={} affectedRows={} elapsedMs={}",
                    event.eventId(), affectedRows, elapsed);
            return SqlReplayResult.success(
                    event.eventId(), affectedRows, elapsed);
        } catch (IllegalArgumentException ex) {
            long elapsed = elapsedMillis(started);
            log.warn("SQL replay rejected eventId={} elapsedMs={} reason={}",
                    event.eventId(), elapsed, ex.getMessage());
            return SqlReplayResult.failure(
                    event.eventId(), elapsed,
                    "SQL_VALIDATION_ERROR",
                    safeMessage(ex));
        } catch (DataAccessException ex) {
            long elapsed = elapsedMillis(started);
            Throwable root = ex.getMostSpecificCause();
            String message = root == null ? ex.getMessage() : root.getMessage();
            log.error("SQL replay failed eventId={} elapsedMs={} error={}",
                    event.eventId(), elapsed, message, ex);
            return SqlReplayResult.failure(
                    event.eventId(), elapsed,
                    "SQL_EXECUTION_ERROR",
                    safeMessage(ex));
        }
    }

    private void validateSql(String sql) {
        if (sql == null || sql.isBlank()) {
            throw new IllegalArgumentException("SQL must not be empty");
        }
        try {
            Statements parsed = CCJSqlParserUtil.parseStatements(sql);
            List<?> statements = parsed.getStatements();
            if (statements == null || statements.size() != 1) {
                throw new IllegalArgumentException(
                        "Exactly one SQL statement is allowed per event");
            }
        } catch (IllegalArgumentException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalArgumentException(
                    "SQL parser rejected the statement: " + ex.getMessage(), ex);
        }
    }

    private int executeStatement(Connection connection, String sql)
            throws SQLException {
        try (Statement statement = connection.createStatement()) {
            boolean hasResultSet = statement.execute(sql);
            if (hasResultSet) {
                int rowCount = 0;
                try (ResultSet resultSet = statement.getResultSet()) {
                    while (resultSet.next()) {
                        rowCount++;
                    }
                }
                return rowCount;
            }
            return Math.max(statement.getUpdateCount(), 0);
        }
    }

    private long elapsedMillis(long startedNanos) {
        return (System.nanoTime() - startedNanos) / 1_000_000;
    }

    private String safeMessage(Exception ex) {
        String message = ex.getMessage();
        if (message == null || message.isBlank()) {
            return ex.getClass().getSimpleName();
        }
        return message.length() > 500 ? message.substring(0, 500) : message;
    }
}
