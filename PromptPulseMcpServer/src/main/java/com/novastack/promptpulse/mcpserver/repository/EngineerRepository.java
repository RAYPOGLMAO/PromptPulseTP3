package com.novastack.promptpulse.mcpserver.repository;

import com.novastack.promptpulse.mcpserver.model.Engineer;
import org.springframework.data.repository.Repository;

import java.util.List;

public interface EngineerRepository
        extends Repository<Engineer, Long> {

    List<Engineer> findByFullNameIgnoreCase(String fullName);

    List<Engineer> findAll();
}