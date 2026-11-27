package com.shadowbase.history;

import com.shadowbase.connection.ConnectionRepository;
import com.shadowbase.history.dto.HistoryResponse;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
public class HistoryService {

    private final HistoryRepository historyRepository;
    private final ConnectionRepository connectionRepository;

    public HistoryService(
            HistoryRepository historyRepository,
            ConnectionRepository connectionRepository
    ) {
        this.historyRepository = historyRepository;
        this.connectionRepository = connectionRepository;
    }

    // Save a query execution record.
    @Transactional
    public HistoryResponse recordExecution(
            UUID connectionId,
            String queryText,
            String status,
            Long rowCount,
            Long updateCount,
            Long executionTimeMs,
            String errorMessage
    ) {
        if (!connectionRepository.existsById(connectionId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Database connection not found"
            );
        }

        if (!"SUCCESS".equals(status) && !"FAILED".equals(status)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Status must be SUCCESS or FAILED"
            );
        }

        QueryExecutionHistory history = new QueryExecutionHistory();

        history.setConnectionId(connectionId);
        history.setQueryText(queryText);
        history.setStatus(status);
        history.setRowCount(rowCount);
        history.setUpdateCount(updateCount);
        history.setExecutionTimeMs(executionTimeMs);
        history.setErrorMessage(errorMessage);

        QueryExecutionHistory saved = historyRepository.save(history);

        return mapToResponse(saved);
    }

    // Get all query history, optionally filtered by connection.
    @Transactional(readOnly = true)
    public List<HistoryResponse> getHistory(UUID connectionId) {

        List<QueryExecutionHistory> histories;

        if (connectionId != null) {
            histories = historyRepository
                    .findByConnectionIdOrderByExecutedAtDesc(connectionId);
        } else {
            histories = historyRepository
                    .findAllByOrderByExecutedAtDesc();
        }

        return histories.stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Get one history record by ID.
    @Transactional(readOnly = true)
    public HistoryResponse getHistoryById(UUID id) {

        QueryExecutionHistory history = historyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Query history record not found"
                ));

        return mapToResponse(history);
    }

    // Delete one history record.
    @Transactional
    public void deleteHistory(UUID id) {

        if (!historyRepository.existsById(id)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Query history record not found"
            );
        }

        historyRepository.deleteById(id);
    }

    // Clear all history for a particular connection.
    @Transactional
    public void clearHistory(UUID connectionId) {

        if (!connectionRepository.existsById(connectionId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Database connection not found"
            );
        }

        historyRepository.deleteByConnectionId(connectionId);
    }

    private HistoryResponse mapToResponse(QueryExecutionHistory history) {

        return new HistoryResponse(
                history.getId(),
                history.getConnectionId(),
                history.getQueryText(),
                history.getStatus(),
                history.getRowCount(),
                history.getUpdateCount(),
                history.getExecutionTimeMs(),
                history.getErrorMessage(),
                history.getExecutedAt()
        );
    }
}