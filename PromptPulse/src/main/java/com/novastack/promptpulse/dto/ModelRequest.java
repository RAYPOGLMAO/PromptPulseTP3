package com.novastack.promptpulse.dto;

public record ModelRequest(
        String provider,
        String modelName,
        Boolean active
) {
}