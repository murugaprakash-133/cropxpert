from __future__ import annotations

import base64
import os
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from app.core.config import BACKEND_ROOT

os.environ.setdefault("YOLO_CONFIG_DIR", str(BACKEND_ROOT / ".data" / "ultralytics"))
from ultralytics import YOLO


def load_yolo_model(model_path: str) -> YOLO:
    """Load the YOLO leaf disease detection model once at startup."""
    resolved = Path(model_path)
    if not resolved.exists():
        raise FileNotFoundError(f"YOLO model weights not found at {resolved}")
    return YOLO(str(resolved))


def decode_and_resize_image(raw_bytes: bytes, size: tuple[int, int] = (640, 640)) -> np.ndarray:
    """Decode uploaded image bytes into an OpenCV BGR array."""
    if not raw_bytes:
        raise ValueError("Uploaded image file is empty")
    array = np.frombuffer(raw_bytes, dtype=np.uint8)
    image = cv2.imdecode(array, cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Uploaded file is not a valid image")
    return cv2.resize(image, size)


def run_yolo_inference(
    model: YOLO,
    image: np.ndarray,
    conf_threshold: float = 0.4,
) -> dict[str, Any]:
    """Run synchronous YOLO detection and return annotated JPEG base64 + detections."""
    results = model(image, conf=conf_threshold, verbose=False)
    annotated = image
    detections: list[dict[str, Any]] = []

    for result in results:
        annotated = result.plot()
        if result.boxes is not None and len(result.boxes) > 0:
            detections = [
                {
                    "class_id": int(class_id),
                    "name": str(result.names.get(int(class_id), "Unknown")),
                    "confidence": round(float(confidence), 4),
                }
                for class_id, confidence in zip(
                    result.boxes.cls.tolist(), result.boxes.conf.tolist()
                )
            ]

    ok, buffer = cv2.imencode(".jpg", annotated)
    if not ok:
        raise RuntimeError("Failed to encode annotated image")

    label = ", ".join(dict.fromkeys(item["name"] for item in detections))
    max_confidence = max((item["confidence"] for item in detections), default=0.0)
    return {
        "image_base64": base64.b64encode(buffer).decode("utf-8"),
        "label": label,
        "detections": detections,
        "max_confidence": round(float(max_confidence), 4),
    }
