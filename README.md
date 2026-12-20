# AgentVoyage

**AgentVoyage** is a full-stack, multi-agent AI travel planning studio built with **LangGraph**, **FastAPI**, **Model Context Protocol (MCP)**, and a **React + Vite + Tailwind CSS + shadcn/ui** frontend.

It coordinates specialized AI agents behind an input guardrail, streams live orchestration state, pauses at a **Human-in-the-Loop (HITL)** approval gate for draft review, persists conversation threads in PostgreSQL, and presents trip results with interactive maps, daily itineraries, and budget analytics.

---

## Architecture & Multi-Agent Workflow

```text
User Brief
   │
   ▼
[1. Planner Agent (Supervisor + Input Guardrail)]
   │  ├── Blocked ──▶ Guardrail Response
   │  └── Allowed ──▶ Dynamic Specialist Routing
   │
   ├──▶ [2. Flight Agent]    ──▶ AviationStack MCP (stdio via uvx)
   ├──▶ [3. Hotel Agent]     ──▶ Tavily MCP (streamable_http)
   ├──▶ [4. Research Agent]  ──▶ OpenWeather MCP (stdio: custom_weather_mcp_server.py)
   ├──▶ [5. Budget Agent]    ──▶ Groq LLM Cost & Feasibility Analysis
   │
   ▼
[6. Itinerary Agent] ──▶ LangGraph HITL Interrupt (Approve or Revise) ──▶ Final Plan
```

### MCP Integrations (`mcp_client.py`)

| Server | Transport | Tools |
| :--- | :--- | :--- |
| **Tavily** | `streamable_http` | `tavily_search` (live hotel & neighborhood research) |
| **AviationStack** | `stdio` (`uvx aviationstack-mcp`) | `list_airports`, `list_airlines`, `flight_arrival_departure_schedule` |
| **Weather** | `stdio` (`custom_weather_mcp_server.py`) | `get_current_weather`, `get_forecast` (OpenWeatherMap) |

---

## Frontend Pages (`web/`)

Built with **React**, **Vite**, **TypeScript**, **Tailwind CSS**, **shadcn/ui** primitives, **Framer Motion**, **Lucide React**, **Recharts**, and **Leaflet**:

- **Landing Page (`/`)**: Hero trip brief launcher, live AI crew overview, and curated destination presets.
- **AI Trip Planner (`/planner`)**: Structured trip parameters + natural-language prompt, live dark-navy/purple agent cockpit, execution trace, and inline HITL approval/revision controls.
- **AI Orchestrator (`/orchestrator`)**: Interactive 6-node LangGraph DAG, telemetry strip, per-agent output inspector, and event log.
- **Trip Results (`/results`, `/trips/:tripId`)**: Interactive Leaflet route map with airport/hotel/day pins, parsed day-by-day itinerary cards, and specialist agent report tabs.
- **Budget Dashboard (`/budget`)**: Recharts allocation donut, category comparison bar chart, daily spend curve, and interactive What-If budget simulator.
- **My Trips (`/trips`)**: Saved trip library with search, status filtering, clone-to-planner, and thread reopening.

---

## Project Structure

```text
.
├── app.py                         # FastAPI server + API routes + SPA static serving
├── backend.py                     # LangGraph multi-agent graph, Groq fallback, PostgresSaver pool
├── mcp_client.py                  # MultiServerMCPClient setup (Tavily, AviationStack, Weather)
├── custom_weather_mcp_server.py   # Custom stdio MCP server for OpenWeatherMap
├── requirements.txt               # Python dependencies
├── web/                           # React + Vite + Tailwind + shadcn/ui frontend
│   ├── src/
│   │   ├── components/            # Navbar, AgentPipelinePanel, InteractiveMap, UI primitives
│   │   ├── context/               # TripContext state & localStorage persistence
│   │   ├── lib/                   # FastAPI client, parsers, presets
│   │   └── pages/                 # Landing, Planner, Orchestrator, Results, Budget, My Trips
│   └── dist/                      # Production Vite bundle served by FastAPI
└── frontend/                      # Legacy Jinja2 template fallback
```

---

## Prerequisites

- **Python 3.11+**
- **Node.js 20+** and **npm**
- **`uv` / `uvx`** (required for `uvx aviationstack-mcp`)
- API keys & database:
  - `GROQ_API_KEY`
  - `TAVILY_API_KEY`
  - `AVIATIONSTACK_API_KEY`
  - `OPENWEATHER_API_KEY`
  - `DATABASE_URL` (PostgreSQL connection string)

---

## Setup & Running Locally

### 1. Backend Setup

```bash
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=qwen/qwen3.8-27b
TAVILY_API_KEY=your_tavily_api_key
AVIATIONSTACK_API_KEY=your_aviationstack_api_key
OPENWEATHER_API_KEY=your_openweather_api_key
DEFAULT_ORIGIN_IATA=DEL
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
```

### 2. Frontend Setup (`web/`)

```bash
cd web
npm install
npm run build
```

### 3. Start the Application

Start the FastAPI backend (serves both the API and the built React frontend at `http://127.0.0.1:8000`):

```bash
uvicorn app:app --host 127.0.0.1 --port 8000
```

For frontend hot-reload development, keep FastAPI running on port `8000` and start Vite in `web/`:

```bash
cd web
npm run dev
```

Vite will run at `http://localhost:5173` and proxy `/api/*` and `/health` requests to `http://127.0.0.1:8000`.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Health check and active backend features |
| `POST` | `/api/travel` | Run the multi-agent workflow (`{ "message": "...", "thread_id": null }`) |
| `POST` | `/api/travel/approve` | Resume a paused HITL thread (`{ "thread_id": "...", "approved": true, "feedback": "" }`) |
