# PromptPulse

PromptPulse is a web application developed as part of TP3 at ISIMM. It helps engineering teams monitor AI token consumption, manage monthly quotas and interact with an AI assistant connected to application data through MCP.

## Features

- Dashboard with token usage statistics.
- Engineer and AI model management.
- Monthly quota tracking and usage validation.
- Searchable consumption history.
- AI chatbot with conversational memory.
- Real-time response streaming.
- MCP integration for retrieving consumption data.

## Tech Stack

- **Backend:** Java, Spring Boot, Spring Data JPA, Hibernate
- **Database:** MySQL
- **AI:** Spring AI, Ollama, MCP
- **Frontend:** HTML, CSS, JavaScript
- **Build:** Maven

## Project Structure

```text
PromptPulseTP3/
├── PromptPulse/            # Main application and web dashboard
├── PromptPulseMcpServer/   # MCP server and tools
├── .gitignore
└── README.md
```

The main application follows a layered architecture using Controllers,
Services, Repositories, Models and DTOs.

## Getting Started

### Prerequisites

- Java
- MySQL
- Maven
- Ollama

### Setup

1. Create a MySQL database named `promptpulse`.
2. Configure your database credentials in `application.properties`.
3. Download the Ollama model:

```bash
ollama pull qwen3:0.6b
```

4. Launch `PromptPulseMcpServer`.
5. Launch `PromptPulse`.
6. Open http://localhost:8080.

## Main REST Endpoints

| Method | Endpoint |
|---|---|
| GET / POST | `/api/engineers` |
| GET / POST | `/api/models` |
| GET / POST | `/api/usages` |
| GET | `/api/engineers/{id}/quota` |
| POST | `/api/ai/ask` |
| GET | `/api/ai/stream` |

## AI Assistant

The assistant retrieves actual consumption data through MCP tools and
maintains context throughout a conversation.

Example:

> **User:** How many tokens has Sarah Miller used this month?
>
> **Assistant:** Sarah Miller has consumed 8,500 tokens this month.
>
> **User:** How many tokens does she have left?
>
> **Assistant:** She has 1,500 tokens remaining.

Responses can also be streamed progressively through the web interface.

## Author

**RAYPOGLMAO** 
