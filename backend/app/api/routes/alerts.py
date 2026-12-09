from fastapi import APIRouter, Query, Request

from app.schemas.alerts import AlertsResponse, TriggerCallRequest, TriggerCallResponse

router = APIRouter(tags=["alerts"])


@router.get("/alerts", response_model=AlertsResponse)
async def get_alerts(
    request: Request,
    lat: float | None = Query(default=None, ge=-90.0, le=90.0),
    lon: float | None = Query(default=None, ge=-180.0, le=180.0),
    location_name: str = Query(default="Your Farm"),
    session_id: str | None = Query(default=None),
    crops: str = Query(default=""),
) -> AlertsResponse:
    """Generate live weather, spray-window, and scan-based agronomy advisories."""
    crop_list = [c.strip() for c in crops.split(",") if c.strip()]
    alerts = await request.app.state.alert_service.generate_alerts(
        lat=lat,
        lon=lon,
        location_name=location_name,
        session_id=session_id,
        crops=crop_list,
    )
    return AlertsResponse(alerts=alerts)


@router.post("/alerts/trigger-call", response_model=TriggerCallResponse)
async def trigger_call(
    request: Request, payload: TriggerCallRequest
) -> TriggerCallResponse:
    """Trigger an optional Twilio voice call alert when credentials are configured."""
    result = request.app.state.alert_service.trigger_voice_call(
        phone=payload.phone,
        alert_text=payload.alert,
        language=payload.language,
    )
    return TriggerCallResponse(**result)
