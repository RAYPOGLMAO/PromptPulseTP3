package com.novastack.promptpulse.repository;

import com.novastack.promptpulse.model.LlmModel;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LlmModelRepository
        extends JpaRepository<LlmModel, Long> {

    boolean existsByProviderIgnoreCaseAndModelNameIgnoreCase(
            String provider,
            String modelName
    );

    boolean existsByProviderIgnoreCaseAndModelNameIgnoreCaseAndIdNot(
            String provider,
            String modelName,
            Long id
    );
}