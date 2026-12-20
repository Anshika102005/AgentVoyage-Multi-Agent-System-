import asyncio
import json
import os
from pathlib import Path
import sys
import time

import airportsdata
import certifi
from dotenv import load_dotenv
from groq import NotFoundError, RateLimitError
from langchain_groq import ChatGroq
from langchain_mcp_adapters.client import MultiServerMCPClient


# ==========================================
# Environment configuration
# ==========================================

os.environ["SSL_CERT_FILE"] = certifi.where()
os.environ["REQUESTS_CA_BUNDLE"] = certifi.where()

load_dotenv(override=True)

TAVILY_API_KEY = os.getenv("TAVILY_API_KEY")
AVIATION_STACK_API_KEY = os.getenv("AVIATIONSTACK_API_KEY")
DEFAULT_ORIGIN_IATA = os.getenv("DEFAULT_ORIGIN_IATA", "DEL")
OPENWEATHER_API_KEY = (
    os.getenv("OPENWEATHER_API_KEY")
    or os.getenv("OPEN_WEATHER_API_KEY")
)
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
MCP_TIMEOUT_SECONDS = float(os.getenv("MCP_TIMEOUT_SECONDS", "45"))


# Automatically find the current project folder.
PROJECT_DIR = Path(__file__).resolve().parent
WEATHER_SERVER_PATH = PROJECT_DIR / "custom_weather_mcp_server.py"


# Preserve the complete Windows environment when starting
# local stdio MCP servers.
AVIATION_ENV = os.environ.copy()
AVIATION_ENV["AVIATION_STACK_API_KEY"] = AVIATION_STACK_API_KEY or ""

WEATHER_ENV = os.environ.copy()
WEATHER_ENV["OPENWEATHER_API_KEY"] = OPENWEATHER_API_KEY or ""


# ==========================================
# LLM (matches backend.py model & fallback)
# ==========================================

GROQ_MODEL = os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b")
GROQ_MAX_TOKENS = int(os.getenv("GROQ_MAX_TOKENS", "850"))
GROQ_FALLBACK_MODELS = [
    m
    for m in dict.fromkeys(
        [GROQ_MODEL, "openai/gpt-oss-20b", "openai/gpt-oss-120b"]
    )
    if m
]

_llm_clients = [
    ChatGroq(
        model=model_name,
        api_key=GROQ_API_KEY,
        max_tokens=GROQ_MAX_TOKENS,
        max_retries=1,
    )
    for model_name in GROQ_FALLBACK_MODELS
]
llm = _llm_clients[0]


# ==========================================
# MCP client configuration
# ==========================================

client = MultiServerMCPClient(
    {
        "tavily": {
            "transport": "streamable_http",
            "url": (
                "https://mcp.tavily.com/mcp/"
                f"?tavilyApiKey={TAVILY_API_KEY}"
            ),
            "timeout": 30.0,
            "sse_read_timeout": 60.0,
        },
        "aviationstack": {
            "transport": "stdio",
            "command": "uvx",
            "args": ["aviationstack-mcp"],
            "env": AVIATION_ENV,
        },
        "weather": {
            "transport": "stdio",
            "command": sys.executable,
            "args": [str(WEATHER_SERVER_PATH)],
            "env": WEATHER_ENV,
        },
    }
)


# ==========================================
# Response normalization helpers
# ==========================================

MAJOR_AIRPORT_CODES = [
    "DEL", "BOM", "BLR", "MAA", "CCU", "DAC", "KTM",
    "NRT", "HND", "KIX", "ICN", "PEK", "PVG", "HKG",
    "SIN", "KUL", "BKK", "CGK", "DXB", "DOH", "JED",
    "IST", "LHR", "CDG", "FRA", "FCO", "MAD", "AMS",
    "JFK", "LAX", "ORD", "YYZ", "SYD",
]


def _extract_mcp_text(result) -> str:
    """Normalize MCP tool output (content blocks, dicts, or strings) to text."""
    if result is None:
        return ""
    if isinstance(result, str):
        return result
    if isinstance(result, list):
        parts = []
        for item in result:
            if isinstance(item, dict) and "text" in item:
                parts.append(str(item["text"]))
            else:
                parts.append(str(item))
        return "\n".join(parts)
    if isinstance(result, dict):
        if "text" in result:
            return str(result["text"])
        return json.dumps(result)
    return str(result)


def _format_tavily_result(raw_text: str) -> str:
    """Format Tavily MCP JSON search output into readable hotel snippets."""
    try:
        payload = json.loads(raw_text)
    except Exception:
        return raw_text

    if not isinstance(payload, dict):
        return raw_text

    results = payload.get("results") or []
    if not results:
        return raw_text

    formatted = []
    for index, item in enumerate(results[:5], 1):
        title = item.get("title", "Unknown")
        url = item.get("url", "")
        snippet = str(item.get("content", "")).strip()
        if len(snippet) > 300:
            snippet = snippet[:300].rsplit(" ", 1)[0] + "..."
        formatted.append(f"{index}. **{title}**\n   {url}\n   {snippet}")

    return "\n\n".join(formatted)


def _fallback_airports_text() -> str:
    """Return major international IATA airports when /airports is plan-restricted."""
    airports = airportsdata.load("IATA")
    codes = list(dict.fromkeys([DEFAULT_ORIGIN_IATA] + MAJOR_AIRPORT_CODES))
    lines = []
    for code in codes:
        info = airports.get(code)
        if not info:
            continue
        name = info.get("name") or "Unknown"
        city = info.get("city") or ""
        country = info.get("country") or ""
        extra = " · ".join(part for part in (city, country) if part)
        lines.append(f"{code} — {name}" + (f" ({extra})" if extra else ""))
    return "\n".join(lines[:30])


def _format_airlines_from_schedule(raw_text: str) -> str | None:
    """Extract unique airline names from an AviationStack MCP schedule JSON payload."""
    try:
        payload = json.loads(raw_text)
    except Exception:
        return None

    if not isinstance(payload, dict) or not payload.get("ok"):
        return None

    rows = payload.get("data") or []
    seen: set[str] = set()
    lines: list[str] = []
    for row in rows:
        airline = (row.get("airline") or "").strip()
        flight_num = (row.get("flight_number") or "").strip()
        if not airline or airline in seen:
            continue
        seen.add(airline)
        code = flight_num[:2] if len(flight_num) >= 2 and flight_num[:2].isalnum() else "-"
        lines.append(f"{code} — {airline}")

    return "\n".join(lines[:25]) if lines else None


# ==========================================
# Diagnostic function
# ==========================================

async def get_all_tools():
    """Load each MCP server separately so one failure does not block others."""
    all_tools = []

    for server_name in ("tavily", "aviationstack", "weather"):
        try:
            tools = await asyncio.wait_for(
                client.get_tools(server_name=server_name),
                timeout=MCP_TIMEOUT_SECONDS,
            )
            all_tools.extend(tools)
            print(f"\nAvailable tools from {server_name} MCP:\n")
            for tool in tools:
                print(tool.name)
        except Exception as error:
            print(f"\nCould not connect to {server_name} MCP:\n{error}\n")

    return all_tools


# ==========================================
# Tavily MCP tool
# ==========================================

search_tool = None


async def initialize_mcp():
    """Initialize only Tavily MCP."""
    global search_tool

    if search_tool is not None:
        return

    tools = await asyncio.wait_for(
        client.get_tools(server_name="tavily"),
        timeout=MCP_TIMEOUT_SECONDS,
    )
    tools_by_name = {tool.name: tool for tool in tools}
    search_tool = tools_by_name.get("tavily_search")

    if search_tool is None:
        available_tools = ", ".join(tools_by_name.keys())
        raise RuntimeError(
            "Tavily MCP connected, but the 'tavily_search' tool was not found. "
            f"Available tools: {available_tools or 'none'}"
        )


async def tavily_mcp_search(query: str) -> str:
    await initialize_mcp()
    result = await asyncio.wait_for(
        search_tool.ainvoke({"query": query}),
        timeout=MCP_TIMEOUT_SECONDS,
    )
    return _format_tavily_result(_extract_mcp_text(result))


# ==========================================
# AviationStack MCP tools
# ==========================================

aviation_tools = {}


async def initialize_aviation_tools():
    global aviation_tools

    if aviation_tools:
        return

    tools = await asyncio.wait_for(
        client.get_tools(server_name="aviationstack"),
        timeout=MCP_TIMEOUT_SECONDS,
    )
    aviation_tools = {tool.name: tool for tool in tools}

    if not aviation_tools:
        raise RuntimeError("AviationStack MCP connected but returned no tools.")


async def aviation_mcp_call(tool_name: str, tool_args: dict = None) -> str:
    await initialize_aviation_tools()

    tool = aviation_tools.get(tool_name)
    if tool is None:
        available_tools = ", ".join(sorted(aviation_tools.keys()))
        raise ValueError(
            f"AviationStack tool '{tool_name}' was not found. "
            f"Available tools: {available_tools or 'none'}"
        )

    result = await asyncio.wait_for(
        tool.ainvoke(tool_args or {}),
        timeout=MCP_TIMEOUT_SECONDS,
    )
    text = _extract_mcp_text(result)

    # Free-tier AviationStack keys restrict /airports and /airlines.
    # Fall back cleanly without failing flight_agent.
    if "function_access_restricted" in text:
        if tool_name == "list_airports":
            return _fallback_airports_text()
        if tool_name == "list_airlines":
            schedule_tool = aviation_tools.get("flight_arrival_departure_schedule")
            if schedule_tool is not None:
                fallback_iata = DEFAULT_ORIGIN_IATA if len(DEFAULT_ORIGIN_IATA) == 3 else "DEL"
                for airport_code in dict.fromkeys([fallback_iata, "DEL", "DXB"]):
                    sched_raw = await asyncio.wait_for(
                        schedule_tool.ainvoke(
                            {
                                "airport_iata_code": airport_code,
                                "schedule_type": "departure",
                                "number_of_flights": 20,
                            }
                        ),
                        timeout=MCP_TIMEOUT_SECONDS,
                    )
                    airlines = _format_airlines_from_schedule(_extract_mcp_text(sched_raw))
                    if airlines:
                        return airlines

    return text


# ==========================================
# Weather MCP tools
# ==========================================

weather_tool = None
forecast_tool = None


async def initialize_weather_tools():
    global weather_tool
    global forecast_tool

    if weather_tool is not None and forecast_tool is not None:
        return

    if not WEATHER_SERVER_PATH.exists():
        raise FileNotFoundError(
            f"Weather MCP server file was not found: {WEATHER_SERVER_PATH}"
        )

    tools = await asyncio.wait_for(
        client.get_tools(server_name="weather"),
        timeout=MCP_TIMEOUT_SECONDS,
    )
    tools_by_name = {tool.name: tool for tool in tools}
    weather_tool = tools_by_name.get("get_current_weather")
    forecast_tool = tools_by_name.get("get_forecast")

    missing_tools = []
    if weather_tool is None:
        missing_tools.append("get_current_weather")
    if forecast_tool is None:
        missing_tools.append("get_forecast")

    if missing_tools:
        available_tools = ", ".join(tools_by_name.keys())
        raise RuntimeError(
            f"Missing Weather MCP tools: {', '.join(missing_tools)}. "
            f"Available tools: {available_tools or 'none'}"
        )


async def weather_mcp_search(city: str) -> str:
    await initialize_weather_tools()
    result = await asyncio.wait_for(
        weather_tool.ainvoke({"city": city}),
        timeout=MCP_TIMEOUT_SECONDS,
    )
    return _extract_mcp_text(result)


async def forecast_mcp_search(city: str) -> str:
    await initialize_weather_tools()
    result = await asyncio.wait_for(
        forecast_tool.ainvoke({"city": city}),
        timeout=MCP_TIMEOUT_SECONDS,
    )
    return _extract_mcp_text(result)


# ==========================================
# Destination extractor
# ==========================================

def extract_destination(query: str) -> str:
    prompt = (
        "Extract only the destination city name (or country if no city is given) "
        "from this travel query. Return only the single name, with no quotes or "
        f"extra text.\n\nQuery: {query}"
    )

    last_exc: Exception | None = None
    for attempt in range(2):
        for model_client in _llm_clients:
            try:
                response = model_client.invoke(prompt)
                return str(response.content).strip().strip('"\'.')
            except (RateLimitError, NotFoundError) as exc:
                last_exc = exc
                continue
        if attempt == 0:
            time.sleep(2)
    raise last_exc  # type: ignore[misc]
