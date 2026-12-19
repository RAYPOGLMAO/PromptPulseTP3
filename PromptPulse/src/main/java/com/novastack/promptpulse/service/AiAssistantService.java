package com.novastack.promptpulse.service;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.session.SessionService;
import org.springframework.ai.session.advisor.SessionAdvisors;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.ToolCallbackProvider;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import reactor.core.publisher.Flux;

import java.util.Arrays;
import java.util.stream.Collectors;

@Service
public class AiAssistantService {

    private static final Logger log =
            LoggerFactory.getLogger(AiAssistantService.class);

    private final ChatClient chatClient;
    private final ToolCallbackProvider toolProvider;

    public AiAssistantService(
            ChatClient.Builder chatClientBuilder,
            SessionService sessionService,
            ToolCallbackProvider toolProvider) {

        this.toolProvider = toolProvider;

        this.chatClient = chatClientBuilder
                .defaultAdvisors(
                        SessionAdvisors.builder(sessionService)
                                .build()
                )
                .build();
    }

    @EventListener(ApplicationReadyEvent.class)
    public void initializeTools() {

        ToolCallback[] tools = getTools();

        for (ToolCallback tool : tools) {

            log.info(
                    "MCP TOOL AVAILABLE: {}",
                    tool.getToolDefinition().name()
            );

            log.info(
                    "MCP TOOL SCHEMA: {}",
                    tool.getToolDefinition().inputSchema()
            );
        }
    }

    private ToolCallback[] getTools() {

        ToolCallback[] tools = toolProvider.getToolCallbacks();

        if (tools.length == 0) {
            throw new IllegalStateException(
                    "No MCP tools discovered. Check MCP server connection."
            );
        }

        return tools;
    }

    private String systemPrompt(ToolCallback[] tools) {

        String toolNames = Arrays.stream(tools)
                .map(tool -> tool.getToolDefinition().name())
                .collect(Collectors.joining(", "));

        return """
                You are PromptPulse, a helpful assistant.

                Available tools: %s

                For questions about an engineer's token usage,
                monthly quota, remaining tokens or quota status,
                you MUST call the monthly usage tool first.

                Provide the engineer's full name to the tool.

                Never guess token consumption figures.
                Answer using the result returned by the tool.

                For follow-up questions, use the engineer's
                name from the conversation history.

                For general questions, answer normally.

                Keep answers concise and accurate.
                """.formatted(toolNames);
    }

    public String ask(
            String question,
            String conversationId) {

        validateRequest(question, conversationId);

        ToolCallback[] tools = getTools();

        String answer = chatClient.prompt()

                .system(systemPrompt(tools))

                .user(question.trim())

                .tools((Object[]) tools)

                .advisors(
                        SessionAdvisors.session(conversationId)
                )

                .call()

                .content();

        return answer == null || answer.isBlank()
                ? "No response was generated."
                : answer;
    }

    public Flux<String> stream(
            String question,
            String conversationId) {

        validateRequest(question, conversationId);

        ToolCallback[] tools = getTools();

        return chatClient.prompt()

                .system(systemPrompt(tools))

                .user(question.trim())

                .tools((Object[]) tools)

                .advisors(
                        SessionAdvisors.session(conversationId)
                )

                .stream()

                .content();
    }

    private void validateRequest(
            String question,
            String conversationId) {

        if (question == null || question.isBlank()) {
            throw new IllegalArgumentException(
                    "Question is required"
            );
        }

        if (question.length() > 8000) {
            throw new IllegalArgumentException(
                    "Question is too long"
            );
        }

        if (conversationId == null
                || conversationId.isBlank()) {

            throw new IllegalArgumentException(
                    "Conversation ID is required"
            );
        }

        if (!conversationId.matches("[a-zA-Z0-9_-]{1,100}")) {
            throw new IllegalArgumentException(
                    "Invalid conversation ID"
            );
        }
    }
}