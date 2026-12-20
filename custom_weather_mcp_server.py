"""Custom stdio MCP server for current weather and 5-day forecast via OpenWeatherMap."""

from collections import Counter, defaultdict
import os

import certifi
import requests
from dotenv import load_dotenv
from mcp.server.fastmcp import FastMCP

load_dotenv(override=True)
os.environ["SSL_CERT_FILE"] = certifi.where()
os.environ["REQUESTS_CA_BUNDLE"] = certifi.where()

CURRENT_URL = "https://api.openweathermap.org/data/2.5/weather"
FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast"
REQUEST_TIMEOUT = 20

mcp = FastMCP("weather")


def _get_api_key() -> str:
    return (
        os.getenv("OPENWEATHER_API_KEY")
        or os.getenv("OPEN_WEATHER_API_KEY")
        or ""
    ).strip()


def _fetch_openweather(url: str, city: str) -> tuple[dict | None, str | None]:
    city_name = (city or "").strip()
    if not city_name:
        return None, "Weather unavailable: destination city was not provided."

    api_key = _get_api_key()
    if not api_key:
        return None, "Weather unavailable: OPENWEATHER_API_KEY is missing."

    try:
        response = requests.get(
            url,
            params={"q": city_name, "appid": api_key, "units": "metric"},
            timeout=REQUEST_TIMEOUT,
        )
        payload = response.json()
    except requests.exceptions.Timeout:
        return None, f"Weather request timed out for {city_name}."
    except Exception as exc:
        return None, f"Weather request failed for {city_name}: {type(exc).__name__}."

    if response.status_code != 200:
        message = payload.get("message") if isinstance(payload, dict) else response.reason
        return None, f"Weather unavailable for {city_name}: {message or response.status_code}."

    return payload, None


@mcp.tool()
def get_current_weather(city: str) -> str:
    """Get current weather conditions for a destination city."""
    data, error = _fetch_openweather(CURRENT_URL, city)
    if error or data is None:
        return error or f"Weather unavailable for {city}."

    name = data.get("name") or city
    country = (data.get("sys") or {}).get("country") or ""
    weather_list = data.get("weather") or []
    condition = (
        weather_list[0].get("description", "Unknown").capitalize()
        if weather_list
        else "Unknown"
    )
    main = data.get("main") or {}
    wind = data.get("wind") or {}
    wind_kmh = round(float(wind.get("speed", 0)) * 3.6, 1)

    return (
        f"{name}{', ' + country if country else ''}\n"
        f"Condition: {condition}\n"
        f"Temperature: {main.get('temp')} °C "
        f"(feels like {main.get('feels_like')} °C)\n"
        f"Humidity: {main.get('humidity')}%\n"
        f"Wind: {wind_kmh} km/h"
    )


@mcp.tool()
def get_forecast(city: str) -> str:
    """Get a 5-day weather forecast summary for a destination city."""
    data, error = _fetch_openweather(FORECAST_URL, city)
    if error or data is None:
        return error or f"No forecast available for {city}."

    entries = data.get("list") or []
    if not entries:
        return f"No forecast available for {city}."

    by_day: dict[str, list[dict]] = defaultdict(list)
    for item in entries:
        dt_txt = item.get("dt_txt", "")
        day = dt_txt.split(" ")[0] if " " in dt_txt else ""
        if day:
            by_day[day].append(item)

    lines: list[str] = []
    for day in sorted(by_day)[:5]:
        items = by_day[day]
        temps_min = [
            item["main"]["temp_min"]
            for item in items
            if isinstance(item.get("main"), dict) and "temp_min" in item["main"]
        ]
        temps_max = [
            item["main"]["temp_max"]
            for item in items
            if isinstance(item.get("main"), dict) and "temp_max" in item["main"]
        ]
        conditions = [
            item["weather"][0].get("description", "Unknown")
            for item in items
            if item.get("weather")
        ]
        pops = [round(float(item.get("pop", 0)) * 100) for item in items]

        low = round(min(temps_min), 1) if temps_min else "N/A"
        high = round(max(temps_max), 1) if temps_max else "N/A"
        top_cond = (
            Counter(conditions).most_common(1)[0][0].capitalize()
            if conditions
            else "Unknown"
        )
        rain_chance = max(pops) if pops else 0

        lines.append(
            f"{day}: {top_cond}, {low}–{high} °C, rain chance {rain_chance}%"
        )

    return "\n".join(lines)


if __name__ == "__main__":
    mcp.run(transport="stdio")
