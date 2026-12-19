package com.novastack.promptpulse.service;

import com.novastack.promptpulse.dto.EngineerResponse;
import com.novastack.promptpulse.dto.QuotaResponse;
import com.novastack.promptpulse.model.Engineer;
import com.novastack.promptpulse.model.LlmModel;
import com.novastack.promptpulse.repository.EngineerRepository;
import com.novastack.promptpulse.repository.UsageLogRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class EngineerService {

    private final EngineerRepository engineerRepository;
    private final UsageLogRepository usageRepository;

    public EngineerService(
            EngineerRepository engineerRepository,
            UsageLogRepository usageRepository) {

        this.engineerRepository = engineerRepository;
        this.usageRepository = usageRepository;
    }

    @Transactional(readOnly = true)
    public List<EngineerResponse> getAllEngineers() {

        return engineerRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public QuotaResponse getQuota(Long engineerId) {

        Engineer engineer = engineerRepository
                .findById(engineerId)
                .orElseThrow(() -> new NoSuchElementException(
                        "Engineer not found"));

        YearMonth month = YearMonth.now();

        LocalDateTime start = month.atDay(1)
                .atStartOfDay();

        LocalDateTime end = month.plusMonths(1)
                .atDay(1)
                .atStartOfDay();

        long consumed = usageRepository
                .getMonthlyConsumption(engineerId, start, end);

        int limit = engineer.getMonthlyTokenLimit();

        long remaining = Math.max(0L, limit - consumed);

        double percentage = limit > 0
                ? consumed * 100.0 / limit
                : 100.0;

        String status;

        if (percentage >= 100) {
            status = "Quota reached";
        } else if (percentage >= 80) {
            status = "Near limit";
        } else {
            status = "Normal";
        }

        return new QuotaResponse(
                engineer.getId(),
                engineer.getFullName(),
                limit,
                consumed,
                remaining,
                percentage,
                status
        );
    }

    private EngineerResponse toResponse(Engineer engineer) {

        List<Long> modelIds = engineer.getModels()
                .stream()
                .map(LlmModel::getId)
                .sorted()
                .toList();

        return new EngineerResponse(
                engineer.getId(),
                engineer.getFullName(),
                engineer.getTeam(),
                engineer.getMonthlyTokenLimit(),
                engineer.getActive(),
                modelIds
        );
    }
}