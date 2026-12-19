package com.novastack.promptpulse.mcpserver.tools;

import com.novastack.promptpulse.mcpserver.model.Engineer;
import com.novastack.promptpulse.mcpserver.repository.EngineerRepository;
import com.novastack.promptpulse.mcpserver.repository.UsageLogRepository;

import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Locale;

@Component
public class MonthlyUsageTools {

    private static final Logger log =
            LoggerFactory.getLogger(MonthlyUsageTools.class);

    private final EngineerRepository engineerRepository;
    private final UsageLogRepository usageRepository;

    public MonthlyUsageTools(
            EngineerRepository engineerRepository,
            UsageLogRepository usageRepository) {

        this.engineerRepository = engineerRepository;
        this.usageRepository = usageRepository;
    }

    @McpTool(
            name = "getMonthlyUsage",
            description = """
                Retrieves actual monthly token consumption,
                quota, remaining tokens and quota status
                for a NovaStack engineer.

                Pass the engineer's full name exactly as
                provided by the user.

                Do not shorten or modify the engineer's name.
                """
    )
    @Transactional(readOnly = true)
    public String getMonthlyUsage(
            @McpToolParam(
                    description = "The exact full name of the engineer",
                    required = true
            )
            String fullName) {

        if (fullName == null || fullName.isBlank()) {
            return "An engineer's full name is required.";
        }

        log.info("MCP getMonthlyUsage called for: {}", fullName);

        List<Engineer> matches = engineerRepository
                .findByFullNameIgnoreCase(fullName.trim());

        boolean corrected = false;

        if (matches.isEmpty()) {
            matches = findSimilarEngineers(fullName);
            corrected = !matches.isEmpty();
        }

        if (matches.isEmpty()) {
            return "Engineer not found: " + fullName;
        }

        if (matches.size() > 1) {
            return "Multiple engineers match that name. "
                    + "Please provide the exact full name.";
        }

        Engineer engineer = matches.get(0);

        if (corrected) {
            log.info(
                    "MCP name correction: {} -> {}",
                    fullName,
                    engineer.getFullName()
            );
        }

        YearMonth month = YearMonth.now();

        LocalDateTime start = month.atDay(1)
                .atStartOfDay();

        LocalDateTime end = month.plusMonths(1)
                .atDay(1)
                .atStartOfDay();

        long consumed = usageRepository
                .getMonthlyConsumption(
                        engineer.getId(),
                        start,
                        end
                );

        int quota = engineer.getMonthlyTokenLimit();

        long remaining = Math.max(0L, quota - consumed);

        double percentage = quota > 0
                ? consumed * 100.0 / quota
                : 100.0;

        String status;

        if (percentage >= 100) {
            status = "Quota reached";
        } else if (percentage >= 80) {
            status = "Near limit";
        } else {
            status = "Normal";
        }

        log.info(
                "MCP result: engineer={}, consumed={}, quota={}, status={}",
                engineer.getFullName(),
                consumed,
                quota,
                status
        );

        String result = String.format(
                Locale.ROOT,
                """
                Engineer: %s
                Team: %s
                Month: %s
                Monthly token limit: %d
                Consumed tokens: %d
                Remaining tokens: %d
                Usage percentage: %.2f%%
                Quota status: %s
                Active: %s
                """,
                engineer.getFullName(),
                engineer.getTeam(),
                month,
                quota,
                consumed,
                remaining,
                percentage,
                status,
                engineer.getActive()
        );

        if (corrected) {
            result = "Closest matching engineer: "
                    + engineer.getFullName()
                    + "\n"
                    + result;
        }

        return result;
    }

    private List<Engineer> findSimilarEngineers(String fullName) {

        String requested = normalize(fullName);

        String[] requestedParts = requested.split(" ");

        if (requestedParts.length < 2) {
            return List.of();
        }

        String requestedSurname =
                requestedParts[requestedParts.length - 1];

        return engineerRepository.findAll()
                .stream()
                .filter(engineer -> {

                    String candidate =
                            normalize(engineer.getFullName());

                    String[] candidateParts = candidate.split(" ");

                    String candidateSurname =
                            candidateParts[candidateParts.length - 1];

                    return requestedSurname.equals(candidateSurname)
                            && levenshtein(requested, candidate) <= 2;
                })
                .toList();
    }

    private String normalize(String name) {
        return name.trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("\\s+", " ");
    }

    private int levenshtein(String first, String second) {

        int[][] distance = new int[
                first.length() + 1
                ][
                second.length() + 1
                ];

        for (int i = 0; i <= first.length(); i++) {
            distance[i][0] = i;
        }

        for (int j = 0; j <= second.length(); j++) {
            distance[0][j] = j;
        }

        for (int i = 1; i <= first.length(); i++) {

            for (int j = 1; j <= second.length(); j++) {

                int cost =
                        first.charAt(i - 1) == second.charAt(j - 1)
                                ? 0 : 1;

                distance[i][j] = Math.min(
                        Math.min(
                                distance[i - 1][j] + 1,
                                distance[i][j - 1] + 1
                        ),
                        distance[i - 1][j - 1] + cost
                );
            }
        }

        return distance[first.length()][second.length()];
    }
}