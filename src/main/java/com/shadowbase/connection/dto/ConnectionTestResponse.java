package com.shadowbase.connection.dto;

import java.time.Instant;
import java.util.UUID;

public record ConnectionTestResponse(

        UUID connectionId,
        String status,
        String message,
        Instant testedAt

) {
}