package com.novastack.promptpulse.dto;

public record QuotaResponse(
        Long engineerId,
        String engineerName,
        Integer monthlyTokenLimit,
        Long consumedTokens,
        Long remainingTokens,
        Double usagePercentage,
        String status
) {
}