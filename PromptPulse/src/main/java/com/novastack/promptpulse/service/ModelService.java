package com.novastack.promptpulse.service;

import com.novastack.promptpulse.dto.ModelResponse;
import com.novastack.promptpulse.model.LlmModel;
import com.novastack.promptpulse.repository.LlmModelRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ModelService {

    private final LlmModelRepository modelRepository;

    public ModelService(LlmModelRepository modelRepository) {
        this.modelRepository = modelRepository;
    }

    @Transactional(readOnly = true)
    public List<ModelResponse> getAllModels() {

        return modelRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private ModelResponse toResponse(LlmModel model) {

        return new ModelResponse(
                model.getId(),
                model.getProvider(),
                model.getModelName(),
                model.getActive()
        );
    }
}