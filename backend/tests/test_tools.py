from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta

import httpx
import pytest

from app.ai.retriever import AgronomyRetriever
from app.ai.tools import build_agronomy_tools
from app.core.config import Settings
from app.services.market import MarketService
from app.services.weather import WeatherService


def test_retriever_covers_all_yolo_classes():
    retriever = AgronomyRetriever()
    docs = retriever.lookup_exact_labels(
        [
            "Apple Scab Leaf",
            "Tomato Early blight leaf",
            "Tomato two spotted spider mites leaf",
            "grape leaf black rot",
        ]
    )
    titles = {doc["title"] for doc in docs}
    assert "Apple Scab Leaf" in titles
    assert "Tomato Early blight leaf" in titles
    assert "Tomato two-spotted spider mites leaf" in titles
    assert "Grape leaf black rot" in titles


@pytest.mark.asyncio
async def test_weather_open_meteo_spray_window():
    sample_open_meteo = {
        "current": {
            "temperature_2m": 22.5,
            "relative_humidity_2m": 86,
            "apparent_temperature": 23.0,
            "precipitation": 0.0,
            "rain": 0.0,
            "weather_code": 3,
            "cloud_cover": 80,
            "wind_speed_10m": 8.0,
        },
        "hourly": {
            "time": [f"2026-12-09T{h:02d}:00" for h in range(24)],
            "temperature_2m": [21.0] * 24,
            "apparent_temperature": [21.0] * 24,
            "relative_humidity_2m": [85] * 24,
            "wind_speed_10m": [10.0] * 24,
            "precipitation": [3.5 if h == 6 else 0.0 for h in range(24)],
            "precipitation_probability": [75 if h == 6 else 10 for h in range(24)],
            "weather_code": [63 if h == 6 else 3 for h in range(24)],
            "cloud_cover": [70] * 24,
        },
        "daily": {
            "sunrise": ["2026-12-09T06:45"],
            "sunset": ["2026-12-09T17:30"],
        },
    }

    transport = httpx.MockTransport(lambda req: httpx.Response(200, json=sample_open_meteo))
    async with httpx.AsyncClient(transport=transport) as client:
        service = WeatherService(http_client=client, settings=Settings())
        summary = await service.evaluate_spray_window(30.9, 75.85)

    assert summary["spray_safe"] is False
    assert summary["next_24h"]["max_rainfall_mm"] == 3.5
    assert summary["next_24h"]["fungal_disease_risk"] == "high"
    assert any("Rain expected" in w for w in summary["warnings"])


@pytest.mark.asyncio
async def test_market_service_uses_exact_state_keyword_param_and_caches():
    captured_params = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_params.append(dict(request.url.params))
        return httpx.Response(
            200,
            json={
                "total": 1,
                "records": [
                    {
                        "commodity": "Tomato",
                        "variety": "Local",
                        "grade": "FAQ",
                        "min_price": "1200",
                        "max_price": "1800",
                        "modal_price": "1500",
                        "market": "Ludhiana",
                        "district": "Ludhiana",
                        "state": "Punjab",
                        "arrival_date": "09/12/2026",
                    }
                ],
            },
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as client:
        service = MarketService(http_client=client, settings=Settings())
        first = await service.get_market_prices(
            state="Punjab", district="Ludhiana", commodity="Tomato"
        )
        second = await service.get_market_prices(
            state="Punjab", district="Ludhiana", commodity="Tomato"
        )

    assert len(captured_params) == 1
    assert captured_params[0]["filters[state.keyword]"] == "Punjab"
    assert captured_params[0]["filters[district]"] == "Ludhiana"
    assert captured_params[0]["filters[commodity]"] == "Tomato"
    assert first["cached"] is False
    assert second["cached"] is True
    assert first["records"][0]["price"] == "1500"


def test_crop_stage_tool():
    retriever = AgronomyRetriever()
    settings = Settings()

    async def noop_client():
        return None

    client = httpx.AsyncClient()
    tools = build_agronomy_tools(
        retriever=retriever,
        weather_service=WeatherService(http_client=client, settings=settings),
        market_service=MarketService(http_client=client, settings=settings),
    )
    stage_tool = next(t for t in tools if t.name == "calculate_crop_stage_guidance")
    sowing_date = (datetime.now(UTC) - timedelta(days=40)).date().isoformat()
    out = json.loads(
        stage_tool.invoke({"crop_name": "Tomato", "sowing_date": sowing_date, "soil_type": "Loamy"})
    )
    assert out["days_after_sowing"] >= 39
    assert "Active Vegetative" in out["stage"]
