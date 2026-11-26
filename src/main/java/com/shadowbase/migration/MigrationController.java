
package com.shadowbase.migration;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.shadowbase.migration.dto.MigrationRequest;
import com.shadowbase.migration.dto.MigrationResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/migrations")
public class MigrationController {

    private final MigrationService migrationService;

    public MigrationController(MigrationService migrationService) {
        this.migrationService = migrationService;
    }

    // ==========================================
    // 1. CREATE MIGRATION
    // ==========================================

    @PostMapping
    public ResponseEntity<MigrationResponse> createMigration(
            @Valid @RequestBody MigrationRequest request) {

        MigrationResponse response =
                migrationService.createMigration(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // ==========================================
    // 2. GET ALL MIGRATIONS
    // ==========================================

    @GetMapping
    public ResponseEntity<List<MigrationResponse>> getAllMigrations(
            @RequestParam(required = false) UUID connectionId) {

        List<MigrationResponse> migrations =
                migrationService.getAllMigrations(connectionId);

        return ResponseEntity.ok(migrations);
    }

    // ==========================================
    // 3. GET MIGRATION BY ID
    // ==========================================

    @GetMapping("/{id}")
    public ResponseEntity<MigrationResponse> getMigration(
            @PathVariable UUID id) {

        MigrationResponse response =
                migrationService.getMigration(id);

        return ResponseEntity.ok(response);
    }

    // ==========================================
    // 4. EXECUTE MIGRATION
    // ==========================================

    @PostMapping("/{id}/execute")
    public ResponseEntity<MigrationResponse> executeMigration(
            @PathVariable UUID id) {

        MigrationResponse response =
                migrationService.executeMigration(id);

        return ResponseEntity.ok(response);
    }

    // ==========================================
    // 5. GET EXECUTION LOGS
    // ==========================================

    @GetMapping("/{id}/logs")
    public ResponseEntity<String> getExecutionLogs(
            @PathVariable UUID id) {

        String logs = migrationService.getExecutionLogs(id);

        return ResponseEntity.ok(logs);
    }

    // ==========================================
    // 6. DELETE DRAFT MIGRATION
    // ==========================================

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMigration(
            @PathVariable UUID id) {

        migrationService.deleteMigration(id);

        return ResponseEntity.noContent().build();
    }
}
/*
API endpoints
Method	            Endpoint	                                                     Purpose
POST	         /api/migrations	                                            Create migration
GET	              /api/migrations	                                         Get all migrations
GET	              /api/migrations?connectionId={id}	                          Filter by connection
GET	              /api/migrations/{id}	                                    Get migration details
POST	          /api/migrations/{id}/execute	E                           xecute migration
GET	             /api/migrations/{id}/logs                               	Get execution logs
DELETE      	/api/migrations/{id}	                            Delete draft
 */