<div align="center">

<img src="https://raw.githubusercontent.com/Anshika102005/Multi-Agent-System/main/assets/logo.png" width="80" alt="AgentVoyage Logo" onerror="this.style.display='none'">

# AgentVoyage

### AI-Powered Multi-Agent Travel Planning System

<p align="center">
  <img src="https://img.shields.io/badge/LangGraph-1.2.2-1a1a2e?style=for-the-badge&logo=langchain&logoColor=white&labelColor=6366f1&color=1e1b4b" alt="LangGraph">
  <img src="https://img.shields.io/badge/FastAPI-0.136-1a1a2e?style=for-the-badge&logo=fastapi&logoColor=white&labelColor=009688&color=1e1b4b" alt="FastAPI">
  <img src="https://img.shields.io/badge/React_+_Vite-TypeScript-1a1a2e?style=for-the-badge&logo=react&logoColor=white&labelColor=61dafb&color=1e1b4b" alt="React + Vite">
  <img src="https://img.shields.io/badge/MCP-Protocol-1a1a2e?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0id2hpdGUiPjxwYXRoIGQ9Ik0xMiAyTDIgN2wxMCA1IDEwLTUtMTAtNXptMCA3bC0xMCA1IDEwIDUgMTAtNS0xMC01eiIvPjwvc3ZnPg==&logoColor=white&labelColor=a855f7&color=1e1b4b" alt="MCP">
  <img src="https://img.shields.io/badge/Groq-LLM_Inference-1a1a2e?style=for-the-badge&logo=groq&logoColor=white&labelColor=f97316&color=1e1b4b" alt="Groq">
  <img src="https://img.shields.io/badge/PostgreSQL-Persistent-1a1a2e?style=for-the-badge&logo=postgresql&logoColor=white&labelColor=336791&color=1e1b4b" alt="PostgreSQL">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.11+-0d1117?style=flat-square&logo=python&logoColor=3776ab" alt="Python 3.11+">
  <img src="https://img.shields.io/badge/Node.js-20+-0d1117?style=flat-square&logo=node.js&logoColor=339933" alt="Node.js 20+">
  <img src="https://img.shields.io/badge/License-MIT-0d1117?style=flat-square&logo=open-source-initiative&logoColor=green" alt="MIT License">
  <img src="https://img.shields.io/badge/Status-Active-success?style=flat-square" alt="Status: Active">
</p>

> **A production-grade, multi-agent AI travel orchestration platform** that coordinates specialized LangGraph agents through Model Context Protocol (MCP) integrations, streams live execution state, enforces input guardrails, pauses at human-in-the-loop approval gates, persists conversation threads in PostgreSQL, and renders interactive trip results with maps, itineraries, and budget analytics.

[Features](#-key-features) &nbsp;|&nbsp; [Architecture](#-multi-agent-architecture) &nbsp;|&nbsp; [Tech Stack](#-tech-stack) &nbsp;|&nbsp; [Setup](#-setup--running-locally) &nbsp;|&nbsp; [API](#-api-reference)

</div>

---

## Key Features

| Feature | Description |
| :--- | :--- |
| **Supervisor Agent Routing** | LLM-driven supervisor dynamically selects which specialist agents to invoke based on the user's travel query (`backend.py:186`) |
| **Input Guardrail** | Validates every request against a travel-domain classifier before any agent runs; blocks off-topic or harmful queries with fail-open safety (`backend.py:190-241`) |
| **Multi-Agent Pipeline** | Five specialist agents -- Flight, Hotel, Weather, Budget, Itinerary -- each with isolated responsibilities and MCP tool bindings |
| **Human-in-the-Loop (HITL)** | LangGraph `interrupt()` pauses execution after draft itinerary generation for user review, approval, or revision feedback (`backend.py:579-602`) |
| **Model Context Protocol** | Three MCP servers connected via `MultiServerMCPClient` using both `streamable_http` and `stdio` transports (`mcp_client.py:80-104`) |
| **LLM Fallback Chain** | Automatic model failover across `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`, and `openai/gpt-oss-120b` on rate limits or not-found errors (`backend.py:67-84`) |
| **Persistent State** | PostgreSQL-backed `PostgresSaver` checkpointer preserves thread state across sessions with connection pooling (`backend.py:759-780`) |
| **Interactive Frontend** | React + Vite SPA with Leaflet maps, Recharts budget dashboards, Framer Motion animations, and a live agent orchestration cockpit |

---

## Multi-Agent Architecture

AgentVoyage uses a **supervisor-worker pattern** built on LangGraph's `StateGraph`. The supervisor agent acts as both an input guardrail and a dynamic router, selecting only the specialist agents relevant to each query. Agents execute sequentially in a defined order, passing accumulated state forward until the itinerary agent produces a draft for human review.

### Agent Orchestration Flowchart

```mermaid
flowchart TD
    User([User Travel Query]) --> API["POST /api/travel<br/>FastAPI Server"]
    API --> Supervisor{{"Supervisor Agent<br/>(Guardrail + Router)"}}

    Supervisor -->|"allowed: false"| Blocked["Guardrail Blocked<br/>Response"]
    Blocked --> End1([End])

    Supervisor -->|"allowed: true<br/>selected_agents"| Route{"Dynamic<br/>Agent Router"}

    Route -->|"flight_agent"| Flight["Flight Agent<br/>AviationStack MCP"]
    Route -->|"hotel_agent"| Hotel["Hotel Agent<br/>Tavily Search MCP"]
    Route -->|"weather_agent"| Weather["Weather Agent<br/>Custom OpenWeather MCP"]
    Route -->|"budget_agent"| Budget["Budget Agent<br/>Groq LLM Analysis"]
    Route -->|"itinerary_agent"| Itinerary["Itinerary Agent<br/>Draft Compilation"]

    Flight --> NextA{"Next Selected<br/>Agent?"}
    Hotel --> NextA
    Weather --> NextA
    Budget --> NextA

    NextA -->|"more agents"| Route
    NextA -->|"all done"| Itinerary

    Itinerary --> HITL{{"Human-in-the-Loop<br/>interrupt() Gate"}}

    HITL -->|"approved: true"| Final["Final Agent<br/>Polished Itinerary"]
    HITL -->|"approved: false<br/>+ feedback"| Revise["Revise with<br/>Human Feedback"]
    Revise --> Final

    Final --> Persist[("PostgreSQL<br/>PostgresSaver")]
    Persist --> Response["Serialized Result<br/>(flights, hotels, weather,<br/>budget, itinerary)"]
    Response --> UI([React Frontend<br/>Maps + Dashboard])

    style Supervisor fill:#6366f1,color:#fff,stroke:#4f46e5,stroke-width:2px
    style HITL fill:#f59e0b,color:#000,stroke:#d97706,stroke-width:2px
    style Flight fill:#1e293b,color:#e2e8f0,stroke:#334155
    style Hotel fill:#1e293b,color:#e2e8f0,stroke:#334155
    style Weather fill:#1e293b,color:#e2e8f0,stroke:#334155
    style Budget fill:#1e293b,color:#e2e8f0,stroke:#334155
    style Itinerary fill:#1e293b,color:#e2e8f0,stroke:#334155
    style Final fill:#10b981,color:#fff,stroke:#059669,stroke-width:2px
    style Blocked fill:#ef4444,color:#fff,stroke:#dc2626
    style Persist fill:#336791,color:#fff,stroke:#264d73
    style UI fill:#61dafb,color:#000,stroke:#21a1c4
```

### Detailed Agent Responsibilities

```mermaid
graph LR
    subgraph MCP_Layer["MCP Tool Layer"]
        T[Tavily streamable_http]
        A[AviationStack stdio/uvx]
        W[OpenWeather stdio/custom]
    end

    subgraph Agents["Specialist Agents"]
        FA["Flight Agent<br/>Airports, airlines, routes,<br/>airfare estimates"]
        HA["Hotel Agent<br/>Live search, neighborhoods,<br/>accommodation"]
        WA["Weather Agent<br/>Current conditions,<br/>5-day forecast"]
        BA["Budget Agent<br/>Cost analysis, feasibility,<br/>saving tips"]
        IA["Itinerary Agent<br/>Day-by-day plan,<br/>integrates all results"]
    end

    FA --> A
    HA --> T
    WA --> W
    BA -.->|"reads flight +<br/>hotel + weather"| FA
    BA -.-> HA
    BA -.-> WA
    IA -.->|"reads all<br/>specialist output"| FA
    IA -.-> HA
    IA -.-> WA
    IA -.-> BA

    style MCP_Layer fill:#1e1b4b,stroke:#6366f1,color:#c7d2fe
    style Agents fill:#0f172a,stroke:#334155,color:#e2e8f0
```

### LangGraph State Machine

The `TravelState` TypedDict (`backend.py:89-113`) carries all data through the graph:

| State Field | Type | Populated By |
| :--- | :--- | :--- |
| `user_query` | `str` | API input |
| `guardrail_allowed` | `bool` | Supervisor Agent |
| `selected_agents` | `list[str]` | Supervisor Agent |
| `trip_constraints` | `dict` | Supervisor Agent (destination, origin, duration, budget, style) |
| `flight_results` | `str` | Flight Agent |
| `hotel_results` | `str` | Hotel Agent |
| `weather_results` | `str` | Weather Agent |
| `budget_results` | `str` | Budget Agent |
| `itinerary` | `str` | Itinerary Agent (draft) |
| `approved` | `bool` | Human-in-the-Loop |
| `human_feedback` | `str` | Human-in-the-Loop |
| `final_response` | `str` | Final Agent |
| `llm_calls` | `int` | All agents (counter) |

Conditional routing (`backend.py:697-716`) ensures agents execute in the fixed order `[flight -> hotel -> weather -> budget -> itinerary]`, skipping any not selected by the supervisor.

---

## MCP Integrations

AgentVoyage connects to external tools through the **Model Context Protocol** using `langchain-mcp-adapters` `MultiServerMCPClient` (`mcp_client.py:80-104`):

| MCP Server | Transport | Command / URL | Tools Exposed | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Tavily** | `streamable_http` | `https://mcp.tavily.com/mcp/?tavilyApiKey=...` | `tavily_search` | Live web search for hotels, neighborhoods, and accommodation research |
| **AviationStack** | `stdio` | `uvx aviationstack-mcp` | `list_airports`, `list_airlines`, `flight_arrival_departure_schedule` | Airport/airline lookup and flight schedule data. Falls back to local `airportsdata` package on free-tier restrictions |
| **Weather** (custom) | `stdio` | `python custom_weather_mcp_server.py` | `get_current_weather`, `get_forecast` | OpenWeatherMap integration: current conditions and 5-day forecast with rain probability |

### Custom Weather MCP Server

`custom_weather_mcp_server.py` is a standalone MCP server built with `mcp.server.fastmcp.FastMCP`. It exposes two tools:

- **`get_current_weather(city)`** -- Returns temperature, feels-like, humidity, wind speed, and conditions from OpenWeatherMap `/data/2.5/weather`
- **`get_forecast(city)`** -- Aggregates 5-day forecast from `/data/2.5/forecast`, computing daily min/max temperatures, dominant conditions, and peak rain probability

---

## Tech Stack

### Backend

| Technology | Version | Role |
| :--- | :--- | :--- |
| **LangGraph** | 1.2.2 | Multi-agent state machine orchestration |
| **LangChain** | 1.3.2 | LLM abstraction and message types |
| **LangChain Groq** | 1.1.3 | Groq inference provider integration |
| **LangChain MCP Adapters** | 0.3.0 | MCP client bridge for LangChain tools |
| **MCP SDK** | >=1.9.2 | Model Context Protocol server/client |
| **FastAPI** | 0.136.3 | REST API server |
| **Uvicorn** | 0.48.0 | ASGI server |
| **psycopg** | 3.3.4 | PostgreSQL driver (binary) |
| **psycopg_pool** | 3.3.1 | Connection pooling |
| **LangGraph Checkpoint Postgres** | 3.1.0 | Persistent thread state |
| **airportsdata** | 20260315 | Local IATA airport fallback data |
| **python-dotenv** | 1.2.2 | Environment variable management |
| **nest_asyncio** | 1.6.0 | Nested event loop support for FastAPI |

### Frontend (`web/`)

| Technology | Role |
| :--- | :--- |
| **React** + **TypeScript** | Component-based SPA |
| **Vite** | Build tool and dev server |
| **Tailwind CSS** | Utility-first styling (dark navy/purple theme) |
| **shadcn/ui** | Accessible component primitives |
| **Leaflet** | Interactive route maps with airport/hotel pins |
| **Recharts** | Budget allocation donut, bar charts, spend curves |
| **Framer Motion** | Page transitions and micro-animations |
| **Lucide React** | Icon library |

### LLM Models

| Model | Provider | Usage |
| :--- | :--- | :--- |
| `qwen/qwen3.8-27b` | Groq | Primary model for all agents |
| `openai/gpt-oss-20b` | Groq | First fallback on rate limit |
| `openai/gpt-oss-120b` | Groq | Second fallback on rate limit |

---

## Project Structure

```
.
├── app.py                         # FastAPI server, CORS, SPA serving, API routes
├── backend.py                     # LangGraph StateGraph, 9 nodes, supervisor routing,
│                                  #   HITL interrupt, PostgresSaver, run/resume helpers
├── mcp_client.py                  # MultiServerMCPClient config (Tavily, AviationStack,
│                                  #   Weather), async tool wrappers, destination extractor
├── custom_weather_mcp_server.py   # Standalone FastMCP stdio server for OpenWeatherMap
├── requirements.txt               # Python dependencies (pinned versions)
├── .env                           # Environment variables (not committed)
├── tools/
│   └── __init__.py                # Tools package
├── web/                           # React + Vite + Tailwind frontend
│   ├── src/
│   │   ├── components/            # Navbar, AgentPipelinePanel, InteractiveMap, UI
│   │   ├── context/               # TripContext state + localStorage persistence
│   │   ├── lib/                   # FastAPI client, response parsers, presets
│   │   └── pages/                 # Landing, Planner, Orchestrator, Results, Budget, Trips
│   └── dist/                      # Production build served by FastAPI
└── frontend/                      # Legacy Jinja2 template fallback
```

---

## Frontend Pages

| Route | Page | Description |
| :--- | :--- | :--- |
| `/` | **Landing** | Hero trip brief launcher, live AI crew overview, curated destination presets |
| `/planner` | **AI Trip Planner** | Structured parameters + natural language prompt, dark-themed agent cockpit with live execution trace, inline HITL approve/revise controls |
| `/orchestrator` | **AI Orchestrator** | Interactive 6-node LangGraph DAG visualization, telemetry strip, per-agent output inspector, event log |
| `/results` | **Trip Results** | Leaflet route map with airport/hotel/day pins, parsed day-by-day itinerary cards, specialist agent report tabs |
| `/trips/:tripId` | **Trip Detail** | Individual saved trip view |
| `/budget` | **Budget Dashboard** | Recharts allocation donut, category comparison bar chart, daily spend curve, interactive What-If budget simulator |
| `/trips` | **My Trips** | Saved trip library with search, status filtering, clone-to-planner, thread reopening |

---

## Setup & Running Locally

### Prerequisites

- **Python 3.11+**
- **Node.js 20+** and **npm**
- **`uv` / `uvx`** (required for `uvx aviationstack-mcp` stdio transport)
- API keys:
  - `GROQ_API_KEY` -- Groq cloud inference
  - `TAVILY_API_KEY` -- Tavily web search MCP
  - `AVIATIONSTACK_API_KEY` -- AviationStack flight data MCP
  - `OPENWEATHER_API_KEY` -- OpenWeatherMap API
  - `DATABASE_URL` -- PostgreSQL connection string (SSL required)

### 1. Clone & Configure

```bash
git clone https://github.com/Anshika102005/Multi-Agent-System.git
cd Multi-Agent-System
```

Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=qwen/qwen3.8-27b
GROQ_MAX_TOKENS=850
TAVILY_API_KEY=your_tavily_api_key
AVIATIONSTACK_API_KEY=your_aviationstack_api_key
OPENWEATHER_API_KEY=your_openweather_api_key
DEFAULT_ORIGIN_IATA=DEL
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
MCP_TIMEOUT_SECONDS=45
```

### 2. Backend Setup

```bash
python -m venv venv

# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Frontend Build

```bash
cd web
npm install
npm run build
cd ..
```

### 4. Start the Application

```bash
uvicorn app:app --host 127.0.0.1 --port 8000
```

The application serves both the API and the built React SPA at `http://127.0.0.1:8000`.

For frontend hot-reload development, keep FastAPI running and start Vite separately:

```bash
cd web
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api/*` and `/health` to the backend.

---

## API Reference

| Method | Endpoint | Request Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | -- | Health check; returns active features list |
| `POST` | `/api/travel` | `{ "message": "string", "thread_id": "string\|null" }` | Run the multi-agent workflow. Creates a new thread or resumes an existing one. Pauses at HITL if itinerary is generated |
| `POST` | `/api/travel/approve` | `{ "thread_id": "string", "approved": bool, "feedback": "string" }` | Resume a paused HITL thread. If `approved` is false, `feedback` is required for revision |
| `GET` | `/{path}` | -- | SPA fallback; serves the React frontend for client-side routing |

### Example: Full Workflow

```bash
# 1. Submit a travel query (returns requires_approval: true at HITL gate)
curl -X POST http://127.0.0.1:8000/api/travel \
  -H "Content-Type: application/json" \
  -d '{"message": "Plan a 5-day trip to Tokyo from Delhi with a $2000 budget"}'

# Response includes: thread_id, itinerary draft, requires_approval, selected_agents, etc.

# 2. Approve the draft itinerary
curl -X POST http://127.0.0.1:8000/api/travel/approve \
  -H "Content-Type: application/json" \
  -d '{"thread_id": "user_<uuid>", "approved": true, "feedback": ""}'

# Response includes: final polished itinerary, flight/hotel/weather/budget results
```

---

## Architecture Highlights

### Supervisor Dynamic Routing

Unlike static pipeline architectures, the supervisor agent parses the user query and returns a JSON object specifying exactly which specialist agents to run (`backend.py:243-270`). This means a simple "what's the weather in Paris?" query only invokes the weather agent, while a full trip planning request chains all five.

### Resilient MCP Connections

Each MCP server initializes lazily and independently (`mcp_client.py:213-230`). If one server fails to connect, the others continue operating. The AviationStack client includes a fallback path using the local `airportsdata` package when the free-tier API restricts certain endpoints (`mcp_client.py:167-181`).

### LLM Failover

Every LLM call routes through `_invoke_llm()` (`backend.py:136-148`), which tries each model in the fallback chain up to 2 times with a 2-second delay between attempts. Rate limits and not-found errors are caught transparently.

### Thread Persistence

All conversation state is checkpointed to PostgreSQL via `PostgresSaver` with a connection pool (min 1, max 5 connections). Threads survive server restarts and can be reopened by their `thread_id` for follow-up queries or HITL resumption.

---

<div align="center">

**Built with LangGraph, FastAPI, MCP, and React**

[Report Bug](https://github.com/Anshika102005/Multi-Agent-System/issues) &middot; [Request Feature](https://github.com/Anshika102005/Multi-Agent-System/issues)

</div>

</content>