from __future__ import annotations

from typing import Annotated, Any, TypedDict

from langchain_core.messages import AnyMessage
from langgraph.graph.message import add_messages


class AgronomyState(TypedDict, total=False):
    """Persistent multi-turn state for the CropXpert LangGraph workflow."""

    messages: Annotated[list[AnyMessage], add_messages]
    session_id: str
    scan_id: str | None
    user_message: str
    detected_labels: list[dict[str, Any]]
    max_confidence: float | None
    low_confidence_scan: bool
    clarification_asked: bool
    needs_clarification: bool
    weather_context: Any
    crop_context: Any
    location: dict[str, Any] | None
    language: str
    intent: str
    disease_context: str
    citations: list[str]
    tools_used: list[str]
    spray_risk_detected: bool
    critic_feedback: str
    retry_count: int
    draft_response: str
    safety_notice: str
    final_response: str
