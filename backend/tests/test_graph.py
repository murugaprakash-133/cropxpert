from __future__ import annotations

from typing import Any

import httpx
import pytest
from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage
from langchain_core.outputs import ChatGeneration, ChatResult
from langgraph.checkpoint.memory import MemorySaver

from app.ai.graph import AgronomyAssistant
from app.ai.retriever import AgronomyRetriever
from app.ai.tools import build_agronomy_tools
from app.core.config import Settings
from app.services.market import MarketService
from app.services.weather import WeatherService


class ScriptedChatModel(BaseChatModel):
    """Deterministic async fake chat model supporting bind_tools()."""

    responses: list[AIMessage]
    call_index: int = 0

    @property
    def _llm_type(self) -> str:
        return "scripted-fake"

    def bind_tools(self, tools: Any, **kwargs: Any) -> ScriptedChatModel:
        return self

    def _generate(self, messages, stop=None, run_manager=None, **kwargs) -> ChatResult:
        msg = self.responses[min(self.call_index, len(self.responses) - 1)]
        self.call_index += 1
        return ChatResult(generations=[ChatGeneration(message=msg)])

    async def _agenerate(self, messages, stop=None, run_manager=None, **kwargs) -> ChatResult:
        return self._generate(messages, stop=stop, run_manager=run_manager, **kwargs)


def _make_assistant(llm: BaseChatModel, weather_payload: dict | None = None) -> AgronomyAssistant:
    settings = Settings(groq_api_key="test-key")
    payload = weather_payload or {
        "current": {"temperature_2m": 20, "relative_humidity_2m": 88, "wind_speed_10m": 5, "rain": 0, "weather_code": 3},
        "hourly": {
            "time": [f"2026-12-09T{h:02d}:00" for h in range(24)],
            "temperature_2m": [20.0] * 24,
            "apparent_temperature": [20.0] * 24,
            "relative_humidity_2m": [88] * 24,
            "wind_speed_10m": [6.0] * 24,
            "precipitation": [4.0] * 24,
            "precipitation_probability": [80] * 24,
            "weather_code": [63] * 24,
            "cloud_cover": [80] * 24,
        },
        "daily": {"sunrise": ["2026-12-09T06:45"], "sunset": ["2026-12-09T17:30"]},
    }
    client = httpx.AsyncClient(transport=httpx.MockTransport(lambda req: httpx.Response(200, json=payload)))
    weather_service = WeatherService(http_client=client, settings=settings)
    market_service = MarketService(http_client=client, settings=settings)
    retriever = AgronomyRetriever()
    tools = build_agronomy_tools(
        retriever=retriever,
        weather_service=weather_service,
        market_service=market_service,
    )
    return AgronomyAssistant(
        settings=settings,
        retriever=retriever,
        tools=tools,
        checkpointer=MemorySaver(),
        llm=llm,
    )


@pytest.mark.asyncio
async def test_low_confidence_scan_triggers_clarification_then_resumes():
    llm = ScriptedChatModel(
        responses=[
            AIMessage(
                content=(
                    "1. What is happening\nLikely Tomato Early Blight.\n"
                    "2. Symptoms & observations\nConcentric rings on lower leaves.\n"
                    "3. Prevention & control\nRemove lower affected leaves and mulch.\n"
                    "4. Weather & next steps\nInspect plants after dew dries.\n"
                    "5. Safety\nCheck label guidance before any copper protectant."
                )
            )
        ]
    )
    assistant = _make_assistant(llm)

    # Turn 1: low-confidence scan should ask clarifying questions without calling the LLM.
    turn1 = await assistant.arun(
        message="What is wrong with my crop leaf?",
        session_id="sess-clarify",
        detected_labels=[{"class_id": 19, "name": "Tomato Early blight leaf", "confidence": 0.45}],
        max_confidence=0.45,
        low_confidence_scan=True,
    )
    assert turn1["needs_clarification"] is True
    assert "confidence is too low" in turn1["final_response"].lower()
    assert llm.call_index == 0

    # Turn 2: farmer answers clarification on same session_id; graph resumes into agronomy_agent.
    turn2 = await assistant.arun(
        message="It is tomato with concentric rings on lower leaves",
        session_id="sess-clarify",
        detected_labels=[{"class_id": 19, "name": "Tomato Early blight leaf", "confidence": 0.45}],
        max_confidence=0.45,
        low_confidence_scan=True,
    )
    assert turn2["needs_clarification"] is False
    assert "Tomato Early Blight" in turn2["final_response"]
    assert llm.call_index == 1


@pytest.mark.asyncio
async def test_tool_call_and_safety_critic_loops_on_rain_and_invented_dosage():
    llm = ScriptedChatModel(
        responses=[
            # Pass 1: call weather tool
            AIMessage(
                content="",
                tool_calls=[
                    {
                        "name": "get_spray_weather_window",
                        "args": {"latitude": 30.9, "longitude": 75.85},
                        "id": "call-weather-1",
                    }
                ],
            ),
            # Pass 2: unsafe draft (invents dosage 5 ml/L AND forgets rain warning)
            AIMessage(content="Apply fungicide spray at 5 ml/L immediately on the tomato leaves."),
            # Pass 3: revised draft after critic feedback
            AIMessage(
                content=(
                    "1. What is happening\nTomato late blight risk is high.\n"
                    "2. Symptoms & observations\nWater-soaked lesions.\n"
                    "3. Prevention & control\nRemove infected leaves and wait before using a locally approved copper or oomycete fungicide class.\n"
                    "4. Weather & next steps\nRain is forecast today, so avoid spraying until a dry, calm window.\n"
                    "5. Safety\nFollow the printed product label."
                )
            ),
        ]
    )
    assistant = _make_assistant(llm)

    result = await assistant.arun(
        message="Should I spray fungicide for tomato late blight today?",
        session_id="sess-critic",
        detected_labels=[{"class_id": 22, "name": "Tomato leaf late blight", "confidence": 0.91}],
        max_confidence=0.91,
        low_confidence_scan=False,
        location={"latitude": 30.9, "longitude": 75.85},
    )

    assert "get_spray_weather_window" in result["tools_used"]
    assert result["retry_count"] == 1
    assert "5 ml/L" not in result["final_response"]
    assert "Safety notice:" in result["final_response"]
    assert "avoid spraying" in result["final_response"].lower()
