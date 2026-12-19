package com.novastack.promptpulse.controller;

import com.novastack.promptpulse.dto.AiAskRequest;
import com.novastack.promptpulse.dto.AiAskResponse;
import com.novastack.promptpulse.service.AiAssistantService;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiAssistantService aiAssistantService;

    public AiController(
            AiAssistantService aiAssistantService) {

        this.aiAssistantService = aiAssistantService;
    }

    @PostMapping("/ask")
    public AiAskResponse ask(
            @RequestBody AiAskRequest request) {

        String answer = aiAssistantService.ask(
                request.question(),
                request.conversationId()
        );

        return new AiAskResponse(
                request.conversationId(),
                answer
        );
    }

    @GetMapping(
            value = "/stream",
            produces = MediaType.TEXT_EVENT_STREAM_VALUE
    )
    public Flux<String> stream(
            @RequestParam("question") String question,
            @RequestParam("conversationId") String conversationId) {

        return aiAssistantService.stream(
                question,
                conversationId
        );
    }
}