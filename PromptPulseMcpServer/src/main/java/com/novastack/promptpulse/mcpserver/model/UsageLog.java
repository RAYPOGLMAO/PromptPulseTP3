package com.novastack.promptpulse.mcpserver.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "usage_logs")
public class UsageLog {

    @Id
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "engineer_id")
    private Engineer engineer;

    @Column(name = "input_tokens")
    private Integer inputTokens;

    @Column(name = "output_tokens")
    private Integer outputTokens;

    @Column(name = "used_at")
    private LocalDateTime usedAt;

    public UsageLog() {
    }

    public Long getId() {
        return id;
    }

    public Engineer getEngineer() {
        return engineer;
    }

    public Integer getInputTokens() {
        return inputTokens;
    }

    public Integer getOutputTokens() {
        return outputTokens;
    }

    public LocalDateTime getUsedAt() {
        return usedAt;
    }
}