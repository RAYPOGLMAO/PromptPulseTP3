package com.novastack.promptpulse.dto;

import java.util.List;

public record EngineerRequest(
        String fullName,
        String team,
        Integer monthlyTokenLimit,
        Boolean active,
        List<Long> modelIds
) {
}