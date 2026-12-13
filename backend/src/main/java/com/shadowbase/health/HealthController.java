package com.shadowbase.health;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final HealthService healthService;

    public HealthController(HealthService healthService) {
        this.healthService = healthService;
    }

    @GetMapping("/backend")
    public ResponseEntity<HealthResponse> checkBackend() {
        return ResponseEntity.ok(healthService.checkBackend());
    }

    @GetMapping("/database")
    public ResponseEntity<HealthResponse> checkDatabase() {

        HealthResponse response = healthService.checkDatabase();

        if ("DOWN".equals(response.status())) {
            return ResponseEntity
                    .status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(response);
        }

        return ResponseEntity.ok(response);
    }
}