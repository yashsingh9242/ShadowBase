
package com.shadowbase.console.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ConsoleRequest(

        @NotNull(message = "Connection ID is required")
        UUID connectionId,

        @NotBlank(message = "SQL query is required")
        @Size(max = 100000, message = "SQL query is too large")
        String query

) {
}
