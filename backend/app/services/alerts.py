from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import Any
from xml.sax.saxutils import escape

from twilio.base.exceptions import TwilioException
from twilio.rest import Client as TwilioClient

from app.core.config import Settings
from app.services.scan_store import ScanStore
from app.services.weather import WeatherService

logger = logging.getLogger(__name__)


class AlertService:
    """Generates weather/disease agronomy advisories and places optional Twilio voice alerts."""

    def __init__(
        self,
        settings: Settings,
        weather_service: WeatherService,
        scan_store: ScanStore,
    ) -> None:
        self._settings = settings
        self._weather = weather_service
        self._scans = scan_store

    async def generate_alerts(
        self,
        *,
        lat: float | None = None,
        lon: float | None = None,
        location_name: str = "Your Farm",
        session_id: str | None = None,
        crops: list[str] | None = None,
    ) -> list[dict[str, Any]]:
        alerts: list[dict[str, Any]] = []
        now_iso = datetime.now(UTC).isoformat()

        if lat is not None and lon is not None and (lat != 0 or lon != 0):
            try:
                spray_eval = await self._weather.evaluate_spray_window(lat, lon)
                current = spray_eval["current"]
                next_24h = spray_eval["next_24h"]

                if next_24h["max_rainfall_mm"] >= 10.0 or current["rainfall"] >= 5.0:
                    alerts.append(
                        {
                            "id": f"rain-{int(datetime.now(UTC).timestamp())}",
                            "title": "Heavy Rain Alert",
                            "content": (
                                f"Significant rainfall expected in the next 24h "
                                f"(up to {next_24h['max_rainfall_mm']} mm, {next_24h['max_rain_probability_pct']}% chance). "
                                "Avoid spraying and ensure field drainage."
                            ),
                            "category": "weather",
                            "priority": "high",
                            "location": location_name,
                            "createdAt": now_iso,
                        }
                    )
                elif not spray_eval["spray_safe"]:
                    alerts.append(
                        {
                            "id": f"spray-{int(datetime.now(UTC).timestamp())}",
                            "title": "Spray Window Caution",
                            "content": " ".join(spray_eval["warnings"]),
                            "category": "weather",
                            "priority": "medium",
                            "location": location_name,
                            "createdAt": now_iso,
                        }
                    )

                if next_24h["fungal_disease_risk"] == "high":
                    alerts.append(
                        {
                            "id": f"fungal-{int(datetime.now(UTC).timestamp())}",
                            "title": "High Fungal Disease Risk",
                            "content": (
                                f"Average humidity over the next 24h is {next_24h['avg_humidity_pct']}%. "
                                "Inspect leaves for blight, scab, or rust spots and avoid overhead irrigation."
                            ),
                            "category": "pest",
                            "priority": "medium",
                            "location": location_name,
                            "createdAt": now_iso,
                        }
                    )

                if current["temperature"] >= 38.0:
                    alerts.append(
                        {
                            "id": f"heat-{int(datetime.now(UTC).timestamp())}",
                            "title": "Heat Stress Advisory",
                            "content": (
                                f"Current temperature is {current['temperature']:.1f}°C. "
                                "Schedule irrigation early morning or late evening to reduce crop stress."
                            ),
                            "category": "irrigation",
                            "priority": "medium",
                            "location": location_name,
                            "createdAt": now_iso,
                        }
                    )
            except Exception:
                logger.exception("Could not generate weather alerts from Open-Meteo")

        if session_id:
            latest_scan = await self._scans.get_latest_for_session(session_id)
            if latest_scan and latest_scan.get("detections"):
                diseased = [
                    d["name"]
                    for d in latest_scan["detections"]
                    if "healthy" not in d["name"].lower()
                    and d["name"] not in {"Apple leaf", "Tomato leaf", "Corn leaf"}
                ]
                if diseased:
                    unique_names = ", ".join(dict.fromkeys(diseased))
                    alerts.append(
                        {
                            "id": f"scan-{latest_scan['scan_id']}",
                            "title": f"Recent Scan: {unique_names}",
                            "content": (
                                f"Your latest crop scan detected {unique_names}. "
                                "Isolate affected leaves and ask CropXpert Chat for a weather-safe treatment plan."
                            ),
                            "category": "pest",
                            "priority": "high",
                            "location": location_name,
                            "createdAt": latest_scan.get("created_at", now_iso),
                        }
                    )

        if not alerts:
            crop_text = ", ".join(crops[:3]) if crops else "your crops"
            alerts.append(
                {
                    "id": "baseline-monitoring",
                    "title": "Routine Crop Monitoring",
                    "content": (
                        f"Weather conditions look stable for {crop_text}. "
                        "Inspect leaf undersides weekly and log field notes in your Crop Calendar."
                    ),
                    "category": "harvest",
                    "priority": "low",
                    "location": location_name,
                    "createdAt": now_iso,
                }
            )

        return alerts

    def trigger_voice_call(self, phone: str, alert_text: str, language: str = "en-IN") -> dict[str, Any]:
        """Trigger an automated Twilio voice call when Twilio credentials are configured."""
        sid = self._settings.twilio_account_sid.strip()
        token = self._settings.twilio_auth_token.strip()
        from_num = self._settings.twilio_from_number.strip()

        if not (sid and token and from_num):
            return {
                "success": False,
                "call_sid": None,
                "message": "Twilio credentials are not configured on the server; alert logged only.",
            }

        voice = "Polly.Raveena" if language in {"en-IN", "ta-IN"} else "alice"
        safe_alert = escape(alert_text)
        twiml = f'<Response><Say language="{escape(language)}" voice="{voice}">{safe_alert}</Say></Response>'

        try:
            client = TwilioClient(sid, token)
            call = client.calls.create(twiml=twiml, to=phone, from_=from_num)
            return {
                "success": True,
                "call_sid": getattr(call, "sid", None),
                "message": "Alert call triggered successfully.",
            }
        except TwilioException as exc:
            logger.exception("Twilio call trigger failed")
            return {
                "success": False,
                "call_sid": None,
                "message": f"Twilio error: {exc}",
            }
