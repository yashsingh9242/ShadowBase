package com.shadowbase.connection.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ConnectionRequest(

        @NotBlank(message = "Connection name is required")
        @Size(max = 100)
        String name,

        @NotBlank(message = "Database type is required")
        @Pattern(
            regexp = "(?i)POSTGRESQL|MYSQL",
            message = "Database type must be POSTGRESQL or MYSQL"
        )
        String databaseType,

        @NotBlank(message = "Host is required")
        @Size(max = 255)
        String host,

        @NotNull(message = "Port is required")
        @Min(1)
        @Max(65535)
        Integer port,

        @NotBlank(message = "Database name is required")
        @Size(max = 100)
        String databaseName,

        @NotBlank(message = "Username is required")
        @Size(max = 100)
        String username,

        @NotBlank(message = "Password is required")
        String password

) {
}