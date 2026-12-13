package com.shadowbase.connection.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record ConnectionResponse(

        UUID id,
        String name,
        String databaseType,
        String host,
        Integer port,
        String databaseName,
        String username,
        LocalDateTime createdAt

) {
}