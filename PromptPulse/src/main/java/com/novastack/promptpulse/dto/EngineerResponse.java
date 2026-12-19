package com.novastack.promptpulse.dto;

import java.util.List;

public record EngineerResponse(
        Long id,
        String fullName,
        String team,
        Integer monthlyTokenLimit,
        Boolean active,
        List<Long> modelIds
) {
}