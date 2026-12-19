package com.novastack.promptpulse.service;

import com.novastack.promptpulse.dto.UsageResponse;
import com.novastack.promptpulse.model.Engineer;
import com.novastack.promptpulse.model.LlmModel;
import com.novastack.promptpulse.model.UsageLog;
import com.novastack.promptpulse.repository.EngineerRepository;
import com.novastack.promptpulse.repository.LlmModelRepository;
import com.novastack.promptpulse.repository.UsageLogRepository;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class UsageService {

    private final EngineerRepository engineerRepository;
    private final LlmModelRepository modelRepository;
    private final UsageLogRepository usageRepository;

    public UsageService(
            EngineerRepository engineerRepository,
            LlmModelRepository modelRepository,
            UsageLogRepository usageRepository) {

        this.engineerRepository = engineerRepository;
        this.modelRepository = modelRepository;
        this.usageRepository = usageRepository;
    }

    @Transactional(readOnly = true)
    public List<UsageResponse> getAllUsages() {

        return usageRepository.findAll(
                        Sort.by(Sort.Direction.DESC, "usedAt", "id"))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public UsageResponse recordUsage(
            Long engineerId,
            Long modelId,
            Integer inputTokens,
            Integer outputTokens,
            String purpose) {

        if (engineerId == null || modelId == null) {
            throw new IllegalArgumentException(
                    "Engineer and model are required");
        }

        Engineer engineer = engineerRepository
                .findById(engineerId)
                .orElseThrow(() -> new NoSuchElementException(
                        "Engineer not found"));

        LlmModel model = modelRepository
                .findById(modelId)
                .orElseThrow(() -> new NoSuchElementException(
                        "Model not found"));

        if (!Boolean.TRUE.equals(engineer.getActive())) {
            throw new IllegalArgumentException(
                    "Engineer is inactive");
        }

        if (!Boolean.TRUE.equals(model.getActive())) {
            throw new IllegalArgumentException(
                    "Model is inactive");
        }

        if (inputTokens == null || outputTokens == null
                || inputTokens < 0 || outputTokens < 0) {
            throw new IllegalArgumentException(
                    "Token quantities must be non-negative");
        }

        if (purpose == null || purpose.isBlank()) {
            throw new IllegalArgumentException(
                    "Purpose is required");
        }

        if (purpose.trim().length() > 255) {
            throw new IllegalArgumentException(
                    "Purpose must not exceed 255 characters");
        }

        boolean allowed = engineer.getModels()
                .stream()
                .anyMatch(m -> m.getId().equals(modelId));

        if (!allowed) {
            throw new IllegalArgumentException(
                    "Engineer does not have access to this model");
        }

        UsageLog usage = new UsageLog(
                engineer,
                model,
                inputTokens,
                outputTokens,
                purpose.trim(),
                LocalDateTime.now()
        );

        UsageLog saved = usageRepository.save(usage);

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public Long getMonthlyConsumption(Long engineerId) {

        YearMonth month = YearMonth.now();

        LocalDateTime start = month.atDay(1)
                .atStartOfDay();

        LocalDateTime end = month.plusMonths(1)
                .atDay(1)
                .atStartOfDay();

        return usageRepository.getMonthlyConsumption(
                engineerId, start, end);
    }

    private UsageResponse toResponse(UsageLog usage) {

        return new UsageResponse(
                usage.getId(),
                usage.getEngineer().getId(),
                usage.getEngineer().getFullName(),
                usage.getModel().getId(),
                usage.getModel().getModelName(),
                usage.getInputTokens(),
                usage.getOutputTokens(),
                (long) usage.getInputTokens()
                        + usage.getOutputTokens(),
                usage.getPurpose(),
                usage.getUsedAt()
        );
    }
}