from __future__ import annotations

import time
from datetime import UTC, datetime
from typing import Any

import httpx

from app.core.config import Settings

# WMO Weather interpretation codes mapped to OpenWeather-compatible UI labels/icons.
_WMO_MAP: dict[int, tuple[str, str, str]] = {
    0: ("Clear", "Clear sky", "01d"),
    1: ("Clear", "Mainly clear", "01d"),
    2: ("Clouds", "Partly cloudy", "02d"),
    3: ("Clouds", "Overcast", "04d"),
    45: ("Clouds", "Foggy", "50d"),
    48: ("Clouds", "Depositing rime fog", "50d"),
    51: ("Drizzle", "Light drizzle", "09d"),
    53: ("Drizzle", "Moderate drizzle", "09d"),
    55: ("Drizzle", "Dense drizzle", "09d"),
    61: ("Rain", "Slight rain", "10d"),
    63: ("Rain", "Moderate rain", "10d"),
    65: ("Rain", "Heavy rain", "10d"),
    80: ("Rain", "Slight rain showers", "09d"),
    81: ("Rain", "Moderate rain showers", "09d"),
    82: ("Rain", "Violent rain showers", "09d"),
    95: ("Thunderstorm", "Thunderstorm", "11d"),
    96: ("Thunderstorm", "Thunderstorm with hail", "11d"),
    99: ("Thunderstorm", "Heavy thunderstorm with hail", "11d"),
}


def _map_wmo(code: int) -> tuple[str, str, str]:
    return _WMO_MAP.get(code, ("Clouds", "Cloudy", "03d"))


def _iso_to_unix(value: str | None, fallback: int) -> int:
    if not value:
        return fallback
    try:
        dt = datetime.fromisoformat(value)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=UTC)
        return int(dt.timestamp())
    except ValueError:
        return fallback


class WeatherService:
    """Open-Meteo weather client with short in-memory TTL caching."""

    def __init__(self, http_client: httpx.AsyncClient, settings: Settings) -> None:
        self._http = http_client
        self._settings = settings
        self._cache: dict[tuple[float, float], tuple[float, dict[str, Any]]] = {}

    async def get_weather(self, lat: float, lon: float, location_name: str = "") -> dict[str, Any]:
        key = (round(lat, 2), round(lon, 2))
        now = time.monotonic()
        cached = self._cache.get(key)
        if cached and now - cached[0] < self._settings.cache_ttl_seconds:
            payload = dict(cached[1])
            if location_name:
                payload["locationName"] = location_name
            return payload

        params = {
            "latitude": lat,
            "longitude": lon,
            "current": (
                "temperature_2m,relative_humidity_2m,apparent_temperature,"
                "precipitation,rain,weather_code,cloud_cover,wind_speed_10m"
            ),
            "hourly": (
                "temperature_2m,relative_humidity_2m,apparent_temperature,"
                "precipitation_probability,precipitation,weather_code,cloud_cover,wind_speed_10m"
            ),
            "daily": "sunrise,sunset",
            "forecast_days": 5,
            "timezone": "auto",
            "wind_speed_unit": "kmh",
        }
        response = await self._http.get(
            self._settings.open_meteo_url,
            params=params,
            timeout=self._settings.http_timeout_seconds,
        )
        response.raise_for_status()
        data = response.json()

        current = data.get("current", {})
        hourly = data.get("hourly", {})
        daily = data.get("daily", {})

        now_unix = int(time.time())
        sunrise = _iso_to_unix((daily.get("sunrise") or [None])[0], now_unix)
        sunset = _iso_to_unix((daily.get("sunset") or [None])[0], now_unix + 43200)

        cond, _, _ = _map_wmo(int(current.get("weather_code", 0) or 0))
        forecast_items: list[dict[str, Any]] = []

        times = hourly.get("time") or []
        temps = hourly.get("temperature_2m") or []
        feels = hourly.get("apparent_temperature") or []
        hums = hourly.get("relative_humidity_2m") or []
        winds = hourly.get("wind_speed_10m") or []
        rains = hourly.get("precipitation") or []
        probs = hourly.get("precipitation_probability") or []
        codes = hourly.get("weather_code") or []
        clouds = hourly.get("cloud_cover") or []

        # Sample every 3 hours (up to 40 points = 5 days) to match UI expectations cleanly.
        for idx in range(0, min(len(times), 120), 3):
            wmo = int(codes[idx] if idx < len(codes) and codes[idx] is not None else 0)
            f_cond, f_desc, f_icon = _map_wmo(wmo)
            dt_text = str(times[idx]).replace("T", " ")
            if len(dt_text) == 16:
                dt_text = f"{dt_text}:00"
            forecast_items.append(
                {
                    "dateTime": dt_text,
                    "temperature": float(temps[idx] if idx < len(temps) and temps[idx] is not None else 25.0),
                    "feelsLike": float(feels[idx] if idx < len(feels) and feels[idx] is not None else 25.0),
                    "humidity": int(hums[idx] if idx < len(hums) and hums[idx] is not None else 50),
                    "windSpeed": float(winds[idx] if idx < len(winds) and winds[idx] is not None else 0.0),
                    "condition": f_cond,
                    "description": f_desc,
                    "rainfall": float(rains[idx] if idx < len(rains) and rains[idx] is not None else 0.0),
                    "precipitationProbability": int(
                        probs[idx] if idx < len(probs) and probs[idx] is not None else 0
                    ),
                    "cloudiness": int(clouds[idx] if idx < len(clouds) and clouds[idx] is not None else 0),
                    "icon": f_icon,
                }
            )

        normalized = {
            "temperature": float(current.get("temperature_2m") or 25.0),
            "humidity": int(current.get("relative_humidity_2m") or 50),
            "rainfall": float(current.get("rain") or current.get("precipitation") or 0.0),
            "windSpeed": float(current.get("wind_speed_10m") or 0.0),
            "condition": cond,
            "locationName": location_name or f"{lat:.2f}, {lon:.2f}",
            "feelsLike": float(current.get("apparent_temperature") or current.get("temperature_2m") or 25.0),
            "sunrise": sunrise,
            "sunset": sunset,
            "forecast": forecast_items,
        }
        self._cache[key] = (now, normalized)
        return normalized

    async def evaluate_spray_window(self, lat: float, lon: float) -> dict[str, Any]:
        """Assess near-term spray suitability and fungal risk from Open-Meteo data."""
        weather = await self.get_weather(lat, lon)
        next_24h = weather.get("forecast", [])[:8]
        max_rain_24h = max((float(item.get("rainfall", 0.0)) for item in next_24h), default=0.0)
        max_rain_prob_24h = max(
            (int(item.get("precipitationProbability", 0)) for item in next_24h), default=0
        )
        max_wind_24h = max((float(item.get("windSpeed", 0.0)) for item in next_24h), default=0.0)
        avg_humidity_24h = (
            sum(int(item.get("humidity", 50)) for item in next_24h) / len(next_24h)
            if next_24h
            else float(weather.get("humidity", 50))
        )

        reasons: list[str] = []
        if float(weather.get("rainfall", 0.0)) > 0.5 or max_rain_24h >= 1.0 or max_rain_prob_24h >= 50:
            reasons.append(
                f"Rain expected within 24h (up to {max_rain_24h:.1f} mm, {max_rain_prob_24h}% probability); "
                "foliar sprays may wash off."
            )
        if float(weather.get("windSpeed", 0.0)) > 15.0 or max_wind_24h > 18.0:
            reasons.append(
                f"High wind speed expected (up to {max_wind_24h:.1f} km/h); spray drift risk is high."
            )

        fungal_risk = "high" if avg_humidity_24h >= 80 else ("moderate" if avg_humidity_24h >= 65 else "low")
        return {
            "spray_safe": len(reasons) == 0,
            "warnings": reasons,
            "current": {
                "temperature": weather["temperature"],
                "humidity": weather["humidity"],
                "rainfall": weather["rainfall"],
                "windSpeed": weather["windSpeed"],
                "condition": weather["condition"],
            },
            "next_24h": {
                "max_rainfall_mm": round(max_rain_24h, 2),
                "max_rain_probability_pct": max_rain_prob_24h,
                "max_wind_kmh": round(max_wind_24h, 1),
                "avg_humidity_pct": round(avg_humidity_24h, 1),
                "fungal_disease_risk": fungal_risk,
            },
        }
