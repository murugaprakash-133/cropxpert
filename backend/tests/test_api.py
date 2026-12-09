from __future__ import annotations

from datetime import UTC, datetime
from types import SimpleNamespace
from typing import Any

import cv2
import httpx
import numpy as np
import pytest
from fastapi.testclient import TestClient
from langgraph.checkpoint.memory import MemorySaver

from app.core.config import Settings
from app.main import create_app


class _FakeBoxes:
    def __init__(self, cls_list: list[int], conf_list: list[float]) -> None:
        self.cls = SimpleNamespace(tolist=lambda: cls_list)
        self.conf = SimpleNamespace(tolist=lambda: conf_list)

    def __len__(self) -> int:
        return len(self.cls.tolist())


class _FakeYoloResult:
    def __init__(self, image: np.ndarray, cls_list: list[int], conf_list: list[float]) -> None:
        self._image = image
        self.names = {19: "Tomato Early blight leaf"}
        self.boxes = _FakeBoxes(cls_list, conf_list)

    def plot(self) -> np.ndarray:
        return self._image


class _FakeYoloModel:
    def __init__(self, conf_value: float = 0.88) -> None:
        self._conf_value = conf_value

    def __call__(self, image: np.ndarray, conf: float = 0.4, verbose: bool = False):
        return [_FakeYoloResult(image, [19], [self._conf_value])]


class _FakeScanStore:
    def __init__(self) -> None:
        self._scans: dict[str, dict[str, Any]] = {}
        self._by_session: dict[str, list[dict[str, Any]]] = {}

    async def save_scan(
        self,
        *,
        session_id: str,
        label: str,
        detections: list[dict[str, Any]],
        max_confidence: float,
        needs_clarification: bool,
        image_url: str = "",
    ) -> dict[str, Any]:
        record = {
            "scan_id": f"scan-{len(self._scans) + 1}",
            "session_id": session_id,
            "label": label,
            "detections": detections,
            "max_confidence": max_confidence,
            "needs_clarification": needs_clarification,
            "image_url": image_url,
            "created_at": datetime.now(UTC).isoformat(),
        }
        self._scans[record["scan_id"]] = record
        self._by_session.setdefault(session_id, []).append(record)
        return record

    async def get_scan(self, scan_id: str) -> dict[str, Any] | None:
        return self._scans.get(scan_id)

    async def get_latest_for_session(self, session_id: str) -> dict[str, Any] | None:
        items = self._by_session.get(session_id) or []
        return items[-1] if items else None


def _png_bytes() -> bytes:
    img = np.zeros((32, 32, 3), dtype=np.uint8)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def _test_app(settings: Settings | None = None):
    return create_app(
        settings=settings or Settings(groq_api_key="test-key"),
        load_vision=False,
        pg_pool_override=SimpleNamespace(),  # type: ignore[arg-type]
        scan_store_override=_FakeScanStore(),
        checkpointer_override=MemorySaver(),
    )


def test_missing_database_url_fails_fast():
    app = create_app(settings=Settings(database_url=""), load_vision=False)
    with pytest.raises(RuntimeError, match="Missing DATABASE_URL"), TestClient(app):
        pass


def test_health_and_upload_to_chat_session_continuity():
    app = _test_app()

    with TestClient(app) as client:
        app.state.yolo_model = _FakeYoloModel(conf_value=0.88)

        captured: dict = {}

        async def fake_arun(**kwargs):
            captured.update(kwargs)
            return {
                "final_response": "Hydrated Tomato Early blight leaf guidance.",
                "intent": "disease_diagnosis",
                "detected_labels": kwargs["detected_labels"],
                "safety_notice": "Follow label.",
                "needs_clarification": False,
                "tools_used": [],
                "citations": ["CropXpert IPM Guide - Tomato Early Blight"],
            }

        app.state.agronomy_assistant.arun = fake_arun

        health_res = client.get("/health")
        assert health_res.status_code == 200
        assert health_res.json()["status"] == "ok"
        assert health_res.json()["persistence"] == "postgres"
        assert health_res.json()["yolo_loaded"] is True

        # Reject invalid image bytes cleanly with 400.
        bad_upload = client.post(
            "/upload",
            files={"file": ("broken.jpg", b"not-an-image", "image/jpeg")},
        )
        assert bad_upload.status_code == 400

        # Valid upload stores scan by session_id without cookies.
        upload_res = client.post(
            "/upload",
            files={"file": ("leaf.png", _png_bytes(), "image/png")},
            data={"session_id": "mobile-test-1"},
        )
        assert upload_res.status_code == 200
        upload_data = upload_res.json()
        assert upload_data["label"] == "Tomato Early blight leaf"
        assert upload_data["session_id"] == "mobile-test-1"
        assert upload_data["needs_clarification"] is False

        # Subsequent /chat with same session_id (no cookies) hydrates scan detections.
        chat_res = client.post(
            "/chat",
            json={
                "message": "How do I treat this?",
                "session_id": "mobile-test-1",
            },
        )
        assert chat_res.status_code == 200
        chat_data = chat_res.json()
        assert chat_data["detected_diseases"][0]["name"] == "Tomato Early blight leaf"
        assert captured["scan_id"] == upload_data["scan_id"]


def test_alerts_and_trigger_call_graceful_when_twilio_unconfigured():
    app = _test_app(Settings())

    with TestClient(app) as client:
        sample_meteo = {
            "current": {
                "temperature_2m": 39.5,
                "relative_humidity_2m": 85,
                "wind_speed_10m": 20.0,
                "rain": 12.0,
                "weather_code": 65,
            },
            "hourly": {
                "time": [f"2026-12-09T{h:02d}:00" for h in range(24)],
                "temperature_2m": [32.0] * 24,
                "apparent_temperature": [34.0] * 24,
                "relative_humidity_2m": [86] * 24,
                "wind_speed_10m": [20.0] * 24,
                "precipitation": [15.0] * 24,
                "precipitation_probability": [90] * 24,
                "weather_code": [65] * 24,
                "cloud_cover": [90] * 24,
            },
            "daily": {"sunrise": ["2026-12-09T06:45"], "sunset": ["2026-12-09T17:30"]},
        }
        app.state.weather_service._http = httpx.AsyncClient(
            transport=httpx.MockTransport(lambda req: httpx.Response(200, json=sample_meteo))
        )

        alerts_res = client.get("/alerts?lat=30.9&lon=75.85&location_name=Ludhiana")
        assert alerts_res.status_code == 200
        titles = {item["title"] for item in alerts_res.json()["alerts"]}
        assert "Heavy Rain Alert" in titles
        assert "High Fungal Disease Risk" in titles
        assert "Heat Stress Advisory" in titles

        call_res = client.post(
            "/alerts/trigger-call",
            json={"phone": "+911234567890", "alert": "Heavy rain expected"},
        )
        assert call_res.status_code == 200
        assert call_res.json()["success"] is False
        assert "not configured" in call_res.json()["message"].lower()


def test_supabase_storage_upload_when_configured():
    app = _test_app(
        Settings(
            supabase_url="https://example.supabase.co",
            supabase_service_role_key="service-role-secret",
            supabase_storage_bucket="leaf-scans",
        )
    )
    captured_requests = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_requests.append((str(request.url), request.headers.get("authorization")))
        return httpx.Response(200, json={"Key": "leaf-scans/test.jpg"})

    with TestClient(app) as client:
        app.state.yolo_model = _FakeYoloModel(conf_value=0.9)
        app.state.storage_service._http = httpx.AsyncClient(
            transport=httpx.MockTransport(handler)
        )

        res = client.post(
            "/upload",
            files={"file": ("leaf.png", _png_bytes(), "image/png")},
            data={"session_id": "supa-1"},
        )
        assert res.status_code == 200
        assert len(captured_requests) == 1
        assert captured_requests[0][0].startswith(
            "https://example.supabase.co/storage/v1/object/leaf-scans/supa-1/"
        )
        assert captured_requests[0][1] == "Bearer service-role-secret"
