
package com.shadowbase.settings.dto;

import java.util.UUID;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record SettingsRequest(

        @NotBlank(message = "Editor theme is required")
        @Pattern(
            regexp = "(?i)DARK|LIGHT",
            message = "Theme must be DARK or LIGHT"
        )
        String editorTheme,

        @NotNull
        @Min(10)
        @Max(30)
        Integer fontSize,

        @NotNull
        @Min(2)
        @Max(8)
        Integer tabSize,

        @NotNull
        Boolean wordWrap,

        @NotNull
        Boolean autoSave,

        UUID defaultConnectionId

) {
}
