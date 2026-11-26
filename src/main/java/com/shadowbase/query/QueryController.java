package com.shadowbase.query;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shadowbase.query.dto.QueryRequest;
import com.shadowbase.query.dto.QueryResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/query")
public class QueryController {

    private final QueryService queryService;

    public QueryController(QueryService queryService) {
        this.queryService = queryService;
    }

    // Execute SQL query

    @PostMapping("/execute")
    public ResponseEntity<QueryResponse> executeQuery(
            @Valid @RequestBody QueryRequest request
    ) {
        QueryResponse response =
                queryService.executeQuery(request);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(response);
    }

    // Get query history

    @GetMapping("/history")
    public ResponseEntity<List<QueryResponse>> getQueryHistory(
            @RequestParam(required = false) UUID connectionId
    ) {
        List<QueryResponse> history =
                queryService.getQueryHistory(connectionId);

        return ResponseEntity.ok(history);
    }

    // Get one query history record

    @GetMapping("/history/{id}")
    public ResponseEntity<QueryResponse> getQueryHistoryById(
            @PathVariable UUID id
    ) {
        QueryResponse response =
                queryService.getQueryHistoryById(id);

        return ResponseEntity.ok(response);
    }

    // Delete one query history record

    @DeleteMapping("/history/{id}")
    public ResponseEntity<Void> deleteQueryHistory(
            @PathVariable UUID id
    ) {
        queryService.deleteQueryHistory(id);

        return ResponseEntity.noContent().build();
    }

    // Clear history for one connection

    @DeleteMapping("/history/connection/{connectionId}")
    public ResponseEntity<Void> clearQueryHistory(
            @PathVariable UUID connectionId
    ) {
        queryService.clearQueryHistory(connectionId);

        return ResponseEntity.noContent().build();
    }
}