package com.shadowbase.history;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface HistoryRepository extends JpaRepository<QueryExecutionHistory, UUID> {

    List<QueryExecutionHistory> findAllByOrderByExecutedAtDesc();

    List<QueryExecutionHistory> findByConnectionIdOrderByExecutedAtDesc(
            UUID connectionId
    );

    void deleteByConnectionId(UUID connectionId);
}