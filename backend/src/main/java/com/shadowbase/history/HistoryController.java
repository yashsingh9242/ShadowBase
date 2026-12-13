package com.shadowbase.history;

import com.shadowbase.history.dto.HistoryResponse;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/history")
public class HistoryController {

    private final HistoryService historyService;

    public HistoryController(HistoryService historyService) {
        this.historyService = historyService;
    }

    // Get all history or filter by connection ID.
    @GetMapping
    public ResponseEntity<List<HistoryResponse>> getHistory(
            @RequestParam(required = false) UUID connectionId
    ) {
        return ResponseEntity.ok(
                historyService.getHistory(connectionId)
        );
    }

    // Get one history record.
    @GetMapping("/{id}")
    public ResponseEntity<HistoryResponse> getHistoryById(
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(
                historyService.getHistoryById(id)
        );
    }

    // Delete one history record.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteHistory(
            @PathVariable UUID id
    ) {
        historyService.deleteHistory(id);
        return ResponseEntity.noContent().build();
    }

    // Clear history for one connection.
    @DeleteMapping("/connection/{connectionId}")
    public ResponseEntity<Void> clearHistory(
            @PathVariable UUID connectionId
    ) {
        historyService.clearHistory(connectionId);
        return ResponseEntity.noContent().build();
    }
}
/*
8. API endpoints
Once the application starts successfully, these endpoints will be available:
Method	            Endpoint	                            Purpose
GET	            /api/history	                             Get all query history
GET         	/api/history?connectionId={uuid}	        Get history for one connection
GET         	/api/history/{id}	                        Get a specific history record
DELETE	        /api/history/{id}	                            Delete one record
DELETE	        /api/history/connection/{connectionId}	    Clear a connection's history

Example:
GET http://localhost:8080/api/history */