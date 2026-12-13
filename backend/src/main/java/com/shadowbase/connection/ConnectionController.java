
package com.shadowbase.connection;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shadowbase.connection.dto.ConnectionRequest;
import com.shadowbase.connection.dto.ConnectionResponse;
import com.shadowbase.connection.dto.ConnectionTestResponse;
import com.shadowbase.connection.service.ConnectionService;

@RestController
@RequestMapping("/api/connections")
public class ConnectionController {

    private final ConnectionService connectionService;

    public ConnectionController(ConnectionService connectionService) {
        this.connectionService = connectionService;
    }

    @PostMapping
    public ResponseEntity<ConnectionResponse> createConnection(
            @Valid @RequestBody ConnectionRequest request) {

        ConnectionResponse response =
                connectionService.createConnection(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping
    public ResponseEntity<List<ConnectionResponse>> getAllConnections() {
        return ResponseEntity.ok(
                connectionService.getAllConnections()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<ConnectionResponse> getConnection(
            @PathVariable UUID id) {

        return ResponseEntity.ok(
                connectionService.getConnection(id)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteConnection(
            @PathVariable UUID id) {

        connectionService.deleteConnection(id);

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/test")
    public ResponseEntity<ConnectionTestResponse> testConnection(
            @PathVariable UUID id) {

        ConnectionTestResponse response =
                connectionService.testConnection(id);

        return ResponseEntity.ok(response);
    }
}
