package com.novastack.promptpulse.service;

import com.novastack.promptpulse.dto.EngineerRequest;
import com.novastack.promptpulse.dto.EngineerResponse;
import com.novastack.promptpulse.dto.ModelRequest;
import com.novastack.promptpulse.dto.ModelResponse;

import com.novastack.promptpulse.model.Engineer;
import com.novastack.promptpulse.model.LlmModel;

import com.novastack.promptpulse.repository.EngineerRepository;
import com.novastack.promptpulse.repository.LlmModelRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Set;

@Service
public class ManagementService {

    private final EngineerRepository engineerRepository;
    private final LlmModelRepository modelRepository;

    public ManagementService(
            EngineerRepository engineerRepository,
            LlmModelRepository modelRepository) {

        this.engineerRepository = engineerRepository;
        this.modelRepository = modelRepository;
    }

    /* =====================================================
       CREATE ENGINEER
       ===================================================== */

    @Transactional
    public EngineerResponse createEngineer(
            EngineerRequest request) {

        Engineer engineer = new Engineer();

        applyEngineerRequest(engineer, request);

        Engineer saved = engineerRepository.save(engineer);

        return toEngineerResponse(saved);
    }

    /* =====================================================
       UPDATE ENGINEER
       ===================================================== */

    @Transactional
    public EngineerResponse updateEngineer(
            Long id,
            EngineerRequest request) {

        Engineer engineer = findEngineer(id);

        applyEngineerRequest(engineer, request);

        Engineer saved = engineerRepository.save(engineer);

        return toEngineerResponse(saved);
    }

    /* =====================================================
       ACTIVATE / DEACTIVATE ENGINEER
       ===================================================== */

    @Transactional
    public EngineerResponse setEngineerActive(
            Long id,
            boolean active) {

        Engineer engineer = findEngineer(id);

        engineer.setActive(active);

        return toEngineerResponse(
                engineerRepository.save(engineer)
        );
    }

    /* =====================================================
       CREATE AI MODEL
       ===================================================== */

    @Transactional
    public ModelResponse createModel(
            ModelRequest request) {

        LlmModel model = new LlmModel();

        applyModelRequest(model, request);

        LlmModel saved = modelRepository.save(model);

        return toModelResponse(saved);
    }

    /* =====================================================
       UPDATE AI MODEL
       ===================================================== */

    @Transactional
    public ModelResponse updateModel(
            Long id,
            ModelRequest request) {

        LlmModel model = findModel(id);

        applyModelRequest(model, request);

        LlmModel saved = modelRepository.save(model);

        return toModelResponse(saved);
    }

    /* =====================================================
       ACTIVATE / DEACTIVATE AI MODEL
       ===================================================== */

    @Transactional
    public ModelResponse setModelActive(
            Long id,
            boolean active) {

        LlmModel model = findModel(id);

        model.setActive(active);

        return toModelResponse(
                modelRepository.save(model)
        );
    }

    /* =====================================================
       ENGINEER VALIDATION
       ===================================================== */

    private void applyEngineerRequest(
            Engineer engineer,
            EngineerRequest request) {

        if (request == null) {

            throw new IllegalArgumentException(
                    "Engineer data is required"
            );
        }

        String fullName = validateText(
                request.fullName(),
                "Full name"
        );

        String team = validateText(
                request.team(),
                "Team"
        );

        if (request.monthlyTokenLimit() == null
                || request.monthlyTokenLimit() <= 0) {

            throw new IllegalArgumentException(
                    "Monthly token limit must be greater than zero"
            );
        }

        if (request.active() == null) {

            throw new IllegalArgumentException(
                    "Engineer active status is required"
            );
        }

        boolean duplicate;

        if (engineer.getId() == null) {

            duplicate = engineerRepository
                    .existsByFullNameIgnoreCase(fullName);

        } else {

            duplicate = engineerRepository
                    .existsByFullNameIgnoreCaseAndIdNot(
                            fullName,
                            engineer.getId()
                    );
        }

        if (duplicate) {

            throw new IllegalArgumentException(
                    "An engineer with this name already exists"
            );
        }

        Set<LlmModel> assignedModels =
                resolveModels(request.modelIds());

        engineer.setFullName(fullName);

        engineer.setTeam(team);

        engineer.setMonthlyTokenLimit(
                request.monthlyTokenLimit()
        );

        engineer.setActive(request.active());

        engineer.getModels().clear();

        engineer.getModels().addAll(assignedModels);
    }

    /* =====================================================
       MODEL VALIDATION
       ===================================================== */

    private void applyModelRequest(
            LlmModel model,
            ModelRequest request) {

        if (request == null) {

            throw new IllegalArgumentException(
                    "Model data is required"
            );
        }

        String provider = validateText(
                request.provider(),
                "Provider"
        );

        String modelName = validateText(
                request.modelName(),
                "Model name"
        );

        if (request.active() == null) {

            throw new IllegalArgumentException(
                    "Model active status is required"
            );
        }

        boolean duplicate;

        if (model.getId() == null) {

            duplicate = modelRepository
                    .existsByProviderIgnoreCaseAndModelNameIgnoreCase(
                            provider,
                            modelName
                    );

        } else {

            duplicate = modelRepository
                    .existsByProviderIgnoreCaseAndModelNameIgnoreCaseAndIdNot(
                            provider,
                            modelName,
                            model.getId()
                    );
        }

        if (duplicate) {

            throw new IllegalArgumentException(
                    "This AI model already exists"
            );
        }

        model.setProvider(provider);

        model.setModelName(modelName);

        model.setActive(request.active());
    }

    /* =====================================================
       MODEL ASSIGNMENTS
       ===================================================== */

    private Set<LlmModel> resolveModels(
            List<Long> modelIds) {

        if (modelIds == null) {

            throw new IllegalArgumentException(
                    "Model assignments are required"
            );
        }

        Set<Long> uniqueIds = new LinkedHashSet<>();

        for (Long modelId : modelIds) {

            if (modelId == null || modelId <= 0) {

                throw new IllegalArgumentException(
                        "Invalid model ID"
                );
            }

            uniqueIds.add(modelId);
        }

        List<LlmModel> models =
                modelRepository.findAllById(uniqueIds);

        if (models.size() != uniqueIds.size()) {

            throw new IllegalArgumentException(
                    "One or more assigned AI models do not exist"
            );
        }

        return new LinkedHashSet<>(models);
    }

    /* =====================================================
       FIND ENTITIES
       ===================================================== */

    private Engineer findEngineer(Long id) {

        return engineerRepository.findById(id)

                .orElseThrow(() ->
                        new NoSuchElementException(
                                "Engineer not found"
                        )
                );
    }

    private LlmModel findModel(Long id) {

        return modelRepository.findById(id)

                .orElseThrow(() ->
                        new NoSuchElementException(
                                "AI model not found"
                        )
                );
    }

    /* =====================================================
       TEXT VALIDATION
       ===================================================== */

    private String validateText(
            String value,
            String fieldName) {

        if (value == null || value.isBlank()) {

            throw new IllegalArgumentException(
                    fieldName + " is required"
            );
        }

        String cleaned = value.trim()
                .replaceAll("\\s+", " ");

        if (cleaned.length() > 255) {

            throw new IllegalArgumentException(
                    fieldName + " must not exceed 255 characters"
            );
        }

        return cleaned;
    }

    /* =====================================================
       DTO MAPPING
       ===================================================== */

    private EngineerResponse toEngineerResponse(
            Engineer engineer) {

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

    private ModelResponse toModelResponse(
            LlmModel model) {

        return new ModelResponse(

                model.getId(),

                model.getProvider(),

                model.getModelName(),

                model.getActive()
        );
    }
}