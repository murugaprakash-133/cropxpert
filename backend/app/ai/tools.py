from __future__ import annotations

import json
from datetime import UTC, datetime

import httpx
from langchain_core.tools import BaseTool, tool

from app.ai.retriever import AgronomyRetriever
from app.services.market import MarketService
from app.services.weather import WeatherService


def build_agronomy_tools(
    *,
    retriever: AgronomyRetriever,
    weather_service: WeatherService,
    market_service: MarketService,
) -> list[BaseTool]:
    """Create LangGraph tools bound to live CropXpert services."""

    @tool
    def lookup_agronomy_guide(query: str, crop: str = "") -> str:
        """Search verified CropXpert disease, pest, and integrated crop management guides."""
        docs = retriever.search(query=query, crop=crop, top_k=3)
        formatted, citations = retriever.format_docs(docs)
        return json.dumps(
            {"guides": formatted, "citations": citations},
            ensure_ascii=False,
        )

    @tool
    async def get_spray_weather_window(latitude: float, longitude: float) -> str:
        """Check current weather and 24-hour forecast from Open-Meteo for spray safety and fungal risk."""
        try:
            summary = await weather_service.evaluate_spray_window(latitude, longitude)
            return json.dumps(summary, ensure_ascii=False)
        except (httpx.HTTPError, ValueError) as exc:
            return json.dumps({"error": f"Weather lookup failed: {exc}"})

    @tool
    async def get_market_prices(
        commodity: str = "",
        state: str = "",
        district: str = "",
        market: str = "",
        variety: str = "",
        grade: str = "",
    ) -> str:
        """Fetch daily Indian mandi (Agmarknet) prices from data.gov.in using exact API filters."""
        try:
            data = await market_service.get_market_prices(
                state=state,
                district=district,
                market=market,
                commodity=commodity,
                variety=variety,
                grade=grade,
                limit=10,
            )
            return json.dumps(
                {
                    "total": data["total"],
                    "records": data["records"][:5],
                    "source": data["source"],
                },
                ensure_ascii=False,
            )
        except (httpx.HTTPError, ValueError) as exc:
            return json.dumps({"error": f"Market price lookup failed: {exc}"})

    @tool
    def calculate_crop_stage_guidance(
        crop_name: str,
        sowing_date: str = "",
        soil_type: str = "",
    ) -> str:
        """Estimate days after sowing (DAS), crop growth stage, and stage-appropriate management tips."""
        das: int | None = None
        if sowing_date.strip():
            try:
                parsed = datetime.fromisoformat(sowing_date)
                if parsed.tzinfo is None:
                    parsed = parsed.replace(tzinfo=UTC)
                das = max(0, (datetime.now(UTC) - parsed).days)
            except ValueError:
                das = None

        if das is None:
            stage = "unknown (sowing date not provided)"
            guidance = (
                "Confirm the sowing/transplanting date to tailor nitrogen, irrigation, "
                "and pre-harvest intervals."
            )
        elif das <= 25:
            stage = f"Seedling / Establishment ({das} DAS)"
            guidance = (
                "Focus on gentle root-zone moisture, weed control, damping-off monitoring, "
                "and starter nutrition without excessive nitrogen."
            )
        elif das <= 55:
            stage = f"Active Vegetative ({das} DAS)"
            guidance = (
                "Support canopy growth with balanced split nutrition; avoid excess nitrogen "
                "if humid fungal risk is high, and scout lower leaves weekly."
            )
        elif das <= 90:
            stage = f"Flowering / Fruit or Grain Fill ({das} DAS)"
            guidance = (
                "Protect pollinators during bloom, maintain consistent soil moisture, "
                "and prioritize potassium/calcium balance while watching for blight or rust."
            )
        else:
            stage = f"Late Maturation / Harvest Window ({das} DAS)"
            guidance = (
                "Observe strict pre-harvest intervals (PHI) before any chemical spray, "
                "taper excess irrigation as advised for the crop, and check local mandi prices."
            )

        soil_note = (
            f"Soil type '{soil_type}': adjust irrigation frequency for water retention."
            if soil_type.strip()
            else "Soil type not specified."
        )
        return json.dumps(
            {
                "crop": crop_name,
                "days_after_sowing": das,
                "stage": stage,
                "guidance": guidance,
                "soil_note": soil_note,
            },
            ensure_ascii=False,
        )

    return [
        lookup_agronomy_guide,
        get_spray_weather_window,
        get_market_prices,
        calculate_crop_stage_guidance,
    ]
