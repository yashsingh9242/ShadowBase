
package com.shadowbase.console;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.shadowbase.console.dto.ConsoleRequest;
import com.shadowbase.console.dto.ConsoleResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/console")
public class ConsoleController {

    private final ConsoleService consoleService;

    public ConsoleController(ConsoleService consoleService) {
        this.consoleService = consoleService;
    }

    // ==========================================
    // EXECUTE SQL QUERY
    // ==========================================

    @PostMapping("/execute")
    public ResponseEntity<ConsoleResponse> executeQuery(
            @Valid @RequestBody ConsoleRequest request) {

        ConsoleResponse response =
                consoleService.executeQuery(request);

        return ResponseEntity.ok(response);
    }
}
/*
8. Test different SQL statements
SQL	Expected behavior
SELECT * FROM students;	Returns rows
INSERT INTO students ...	Returns affected rows
UPDATE students SET ...	Returns affected rows
DELETE FROM students ...	Returns affected rows
CREATE TABLE ...	Returns success
ALTER TABLE ...	Returns success

Use a test database because these statements can modify or delete real data. 
*/