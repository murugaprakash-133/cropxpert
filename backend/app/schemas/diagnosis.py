from pydantic import BaseModel, Field


class DetectionItem(BaseModel):
    """Single leaf/disease detection returned by YOLOv8."""

    class_id: int
    name: str
    confidence: float = Field(ge=0.0, le=1.0)


class UploadResponse(BaseModel):
    """Response schema for leaf image analysis."""

    scan_id: str
    session_id: str
    image: str
    label: str
    detections: list[DetectionItem]
    max_confidence: float = Field(ge=0.0, le=1.0)
    needs_clarification: bool
