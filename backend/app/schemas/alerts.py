from typing import Literal

from pydantic import BaseModel, Field


class AdvisoryItem(BaseModel):
    """Actionable weather, spray, or disease alert shown on Home screen."""

    id: str
    title: str
    content: str
    category: Literal["weather", "pest", "fertilizer", "irrigation", "harvest"]
    priority: Literal["low", "medium", "high"]
    location: str
    createdAt: str


class AlertsResponse(BaseModel):
    """List of generated agronomy alerts."""

    alerts: list[AdvisoryItem]


class TriggerCallRequest(BaseModel):
    """Request to place an automated Twilio voice alert call."""

    phone: str = Field(min_length=7, max_length=20)
    alert: str = Field(min_length=1, max_length=500)
    language: str = "en-IN"


class TriggerCallResponse(BaseModel):
    """Result of a Twilio call trigger attempt."""

    success: bool
    call_sid: str | None = None
    message: str = ""
