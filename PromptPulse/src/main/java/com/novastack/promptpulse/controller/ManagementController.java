package com.novastack.promptpulse.controller;

import com.novastack.promptpulse.dto.EngineerRequest;
import com.novastack.promptpulse.dto.EngineerResponse;
import com.novastack.promptpulse.dto.ModelRequest;
import com.novastack.promptpulse.dto.ModelResponse;

import com.novastack.promptpulse.service.ManagementService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ManagementController {

    private final ManagementService managementService;

    public ManagementController(
            ManagementService managementService) {

        this.managementService = managementService;
    }

    /* =====================================================
       ENGINEER ENDPOINTS
       ===================================================== */

    @PostMapping("/engineers")
    public ResponseEntity<EngineerResponse> createEngineer(
            @RequestBody EngineerRequest request) {

        EngineerResponse response =
                managementService.createEngineer(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @PutMapping("/engineers/{id}")
    public EngineerResponse updateEngineer(
            @PathVariable("id") Long id,
            @RequestBody EngineerRequest request) {

        return managementService.updateEngineer(
                id,
                request
        );
    }

    @PatchMapping("/engineers/{id}/active")
    public EngineerResponse setEngineerActive(
            @PathVariable("id") Long id,
            @RequestParam("active") boolean active) {

        return managementService.setEngineerActive(
                id,
                active
        );
    }

    /* =====================================================
       AI MODEL ENDPOINTS
       ===================================================== */

    @PostMapping("/models")
    public ResponseEntity<ModelResponse> createModel(
            @RequestBody ModelRequest request) {

        ModelResponse response =
                managementService.createModel(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @PutMapping("/models/{id}")
    public ModelResponse updateModel(
            @PathVariable("id") Long id,
            @RequestBody ModelRequest request) {

        return managementService.updateModel(
                id,
                request
        );
    }

    @PatchMapping("/models/{id}/active")
    public ModelResponse setModelActive(
            @PathVariable("id") Long id,
            @RequestParam("active") boolean active) {

        return managementService.setModelActive(
                id,
                active
        );
    }
}