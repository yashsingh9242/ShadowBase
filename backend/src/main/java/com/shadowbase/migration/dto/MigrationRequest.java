
package com.shadowbase.migration.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record MigrationRequest(

        @NotNull(message = "Connection ID is required")
        UUID connectionId,

        @NotBlank(message = "Migration name is required")
        @Size(max = 150)
        String name,

        @NotBlank(message = "Migration version is required")
        @Size(max = 50)
        String version,

        @Size(max = 500)
        String description,

        @NotBlank(message = "SQL script is required")
        String sqlScript

) {
}
