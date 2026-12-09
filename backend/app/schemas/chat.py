from typing import Any, Literal

from pydantic import BaseModel, Field

from .diagnosis import DetectionItem


class LocationInput(BaseModel):
    """Optional farmer location metadata."""

    latitude: float | None = None
    longitude: float | None = None
    address: str = ""
    district: str = ""
    state: str = ""


class CropItemInput(BaseModel):
    """Individual crop entry from farmer's crop calendar."""

    name: str
    sowing_date: str | None = None
    harvest_date: str | None = None


class CropContextInput(BaseModel):
    """Structured farm & crop context sent by mobile client."""

    crops: list[CropItemInput | str] = Field(default_factory=list)
    soil_type: str = ""
    farm_size: float | None = None


class ChatRequest(BaseModel):
    """Incoming chat payload from the mobile app."""

    message: str = Field(min_length=1, max_length=2000)
    session_id: str | None = None
    scan_id: str | None = None
    detected_labels: list[DetectionItem] | None = None
    weather_context: str | dict[str, Any] = ""
    crop_context: str | CropContextInput = ""
    location: LocationInput | None = None
    language: Literal["en", "pa"] = "en"


class ChatResponse(BaseModel):
    """Structured response returned by the LangGraph agronomy assistant."""

    response: str
    intent: str
    detected_diseases: list[dict[str, Any]]
    safety_notice: str = ""
    needs_clarification: bool = False
    tools_used: list[str] = Field(default_factory=list)
    citations: list[str] = Field(default_factory=list)
    session_id: str
    scan_id: str | None = None
