
package com.shadowbase.settings.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record SettingsResponse(

        String editorTheme,
        Integer fontSize,
        Integer tabSize,
        Boolean wordWrap,
        Boolean autoSave,
        UUID defaultConnectionId,
        LocalDateTime updatedAt

) {
}
