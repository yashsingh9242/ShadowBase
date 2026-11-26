
package com.shadowbase.settings;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.shadowbase.settings.dto.SettingsRequest;
import com.shadowbase.settings.dto.SettingsResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    // ==========================================
    // 1. GET SETTINGS
    // ==========================================

    @GetMapping
    public ResponseEntity<SettingsResponse> getSettings() {

        SettingsResponse response =
                settingsService.getSettings();

        return ResponseEntity.ok(response);
    }

    // ==========================================
    // 2. UPDATE SETTINGS
    // ==========================================

    @PutMapping
    public ResponseEntity<SettingsResponse> updateSettings(
            @Valid @RequestBody SettingsRequest request) {

        SettingsResponse response =
                settingsService.updateSettings(request);

        return ResponseEntity.ok(response);
    }
}
/*8. Settings API endpoints 
Implemented

Method	 Endpoint	 Purpose
GET	  /api/settings	 Get current settings
PUT	 /api/settings	 Update settings

Base URL: http://localhost:8080 

9. Test using Postman
Test 1 — Get settings

Method: GET
http://localhost:8080/api/settings


Expected response:
{
  "editorTheme": "DARK",
  "fontSize": 14,
  "tabSize": 4,
  "wordWrap": true,
  "autoSave": true,
  "defaultConnectionId": null,
  "updatedAt": "2026-11-26T12:30:00"
}


Test 2 — Update settings

Method: PUT
http://localhost:8080/api/settings


Body → raw → JSON:
{
  "editorTheme": "DARK",
  "fontSize": 16,
  "tabSize": 4,
  "wordWrap": true,
  "autoSave": false,
  "defaultConnectionId": "66e71462-cfcc-4f66-a4a1-3d3f5bda821c"
}


Use null for defaultConnectionId if you don't want a default connection.

Expected response: 200 OK with the updated settings.

*/