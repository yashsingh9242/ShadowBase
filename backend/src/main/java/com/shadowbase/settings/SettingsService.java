
package com.shadowbase.settings;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.shadowbase.connection.ConnectionRepository;
import com.shadowbase.settings.dto.SettingsRequest;
import com.shadowbase.settings.dto.SettingsResponse;

@Service
public class SettingsService {

    private static final Long SETTINGS_ID = 1L;

    private final SettingsRepository settingsRepository;
    private final ConnectionRepository connectionRepository;

    public SettingsService(
            SettingsRepository settingsRepository,
            ConnectionRepository connectionRepository) {

        this.settingsRepository = settingsRepository;
        this.connectionRepository = connectionRepository;
    }

    // ==========================================
    // 1. GET APPLICATION SETTINGS
    // ==========================================

    @Transactional
    public SettingsResponse getSettings() {

        Settings settings = getOrCreateSettings();

        return mapToResponse(settings);
    }

    // ==========================================
    // 2. UPDATE APPLICATION SETTINGS
    // ==========================================

    @Transactional
    public SettingsResponse updateSettings(SettingsRequest request) {

        validateSettings(request);

        if (request.defaultConnectionId() != null
                && !connectionRepository.existsById(
                        request.defaultConnectionId())) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Selected default database connection was not found"
            );
        }

        Settings settings = getOrCreateSettings();

        settings.setEditorTheme(
                request.editorTheme().toUpperCase()
        );

        settings.setFontSize(request.fontSize());
        settings.setTabSize(request.tabSize());
        settings.setWordWrap(request.wordWrap());
        settings.setAutoSave(request.autoSave());

        settings.setDefaultConnectionId(
                request.defaultConnectionId()
        );

        Settings saved = settingsRepository.save(settings);

        return mapToResponse(saved);
    }

    // ==========================================
    // 3. GET OR CREATE DEFAULT SETTINGS
    // ==========================================

    private Settings getOrCreateSettings() {

        Optional<Settings> existing =
                settingsRepository.findById(SETTINGS_ID);

        if (existing.isPresent()) {
            return existing.get();
        }

        Settings settings = new Settings();

        return settingsRepository.save(settings);
    }

    // ==========================================
    // 4. VALIDATE SETTINGS
    // ==========================================

    private void validateSettings(SettingsRequest request) {

        if (request.tabSize() != 2
                && request.tabSize() != 4
                && request.tabSize() != 8) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tab size must be 2, 4 or 8"
            );
        }
    }

    // ==========================================
    // 5. MAP ENTITY TO RESPONSE DTO
    // ==========================================

    private SettingsResponse mapToResponse(Settings settings) {

        return new SettingsResponse(
                settings.getEditorTheme(),
                settings.getFontSize(),
                settings.getTabSize(),
                settings.getWordWrap(),
                settings.getAutoSave(),
                settings.getDefaultConnectionId(),
                settings.getUpdatedAt()
        );
    }
}
