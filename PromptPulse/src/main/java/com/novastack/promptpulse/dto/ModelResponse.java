package com.novastack.promptpulse.dto;

public record ModelResponse(
        Long id,
        String provider,
        String modelName,
        Boolean active
) {
}