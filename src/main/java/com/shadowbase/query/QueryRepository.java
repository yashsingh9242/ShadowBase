package com.shadowbase.query;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface QueryRepository
        extends JpaRepository<QueryExecutionRecord, UUID> {

    List<QueryExecutionRecord>
    findByConnectionIdOrderByExecutedAtDesc(UUID connectionId);

    List<QueryExecutionRecord>
    findAllByOrderByExecutedAtDesc();

    void deleteByConnectionId(UUID connectionId);
}