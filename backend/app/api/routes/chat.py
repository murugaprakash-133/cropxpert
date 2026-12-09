import json
import os
from collections.abc import AsyncIterator

import httpx
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse

from app.schemas.chat import ChatRequest, ChatResponse

router = APIRouter(tags=["chat"])


async def _resolve_scan_context(
    request: Request, payload: ChatRequest, session_id: str
) -> tuple[str | None, list[dict], float | None, bool]:
    scan_store = request.app.state.scan_store
    if payload.detected_labels is not None:
        labels = [item.model_dump() for item in payload.detected_labels]
        max_conf = max((float(item.get("confidence", 0.0)) for item in labels), default=0.0)
        needs_clarification = (
            len(labels) == 0 or max_conf < request.app.state.settings.clarification_confidence_threshold
        )
        return payload.scan_id, labels, max_conf, needs_clarification

    scan = (
        await scan_store.get_scan(payload.scan_id)
        if payload.scan_id
        else await scan_store.get_latest_for_session(session_id)
    )
    if scan:
        return (
            scan["scan_id"],
            list(scan.get("detections", [])),
            float(scan.get("max_confidence", 0.0)),
            bool(scan.get("needs_clarification", False)),
        )
    return payload.scan_id, [], None, False


@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: Request, payload: ChatRequest) -> ChatResponse:
    """Run the stateful LangGraph agronomy assistant for a farmer query."""
    session_id = (payload.session_id or "").strip() or f"srv-{os.urandom(8).hex()}"
    scan_id, detected_labels, max_confidence, low_conf_scan = await _resolve_scan_context(
        request, payload, session_id
    )

    assistant = request.app.state.agronomy_assistant
    try:
        result = await assistant.arun(
            message=payload.message.strip(),
            session_id=session_id,
            scan_id=scan_id,
            detected_labels=detected_labels,
            max_confidence=max_confidence,
            low_confidence_scan=low_conf_scan,
            weather_context=payload.weather_context,
            crop_context=payload.crop_context.model_dump()
            if hasattr(payload.crop_context, "model_dump")
            else payload.crop_context,
            location=payload.location.model_dump() if payload.location else None,
            language=payload.language,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return ChatResponse(
        response=result["final_response"],
        intent=result.get("intent", "general_agronomy"),
        detected_diseases=result.get("detected_labels", []),
        safety_notice=result.get("safety_notice", ""),
        needs_clarification=bool(result.get("needs_clarification", False)),
        tools_used=result.get("tools_used", []),
        citations=result.get("citations", []),
        session_id=session_id,
        scan_id=scan_id,
    )


@router.post("/chat/stream")
async def chat_stream_endpoint(request: Request, payload: ChatRequest) -> StreamingResponse:
    """Server-Sent Events wrapper streaming graph progress and final agronomy response."""
    session_id = (payload.session_id or "").strip() or f"srv-{os.urandom(8).hex()}"
    scan_id, detected_labels, max_confidence, low_conf_scan = await _resolve_scan_context(
        request, payload, session_id
    )
    assistant = request.app.state.agronomy_assistant

    async def event_generator() -> AsyncIterator[str]:
        yield f"data: {json.dumps({'event': 'started', 'session_id': session_id})}\n\n"
        try:
            result = await assistant.arun(
                message=payload.message.strip(),
                session_id=session_id,
                scan_id=scan_id,
                detected_labels=detected_labels,
                max_confidence=max_confidence,
                low_confidence_scan=low_conf_scan,
                weather_context=payload.weather_context,
                crop_context=payload.crop_context.model_dump()
                if hasattr(payload.crop_context, "model_dump")
                else payload.crop_context,
                location=payload.location.model_dump() if payload.location else None,
                language=payload.language,
            )
            yield f"data: {json.dumps({'event': 'complete', 'response': result['final_response'], 'intent': result.get('intent'), 'tools_used': result.get('tools_used', []), 'citations': result.get('citations', []), 'safety_notice': result.get('safety_notice', ''), 'session_id': session_id})}\n\n"
        except (ValueError, RuntimeError, httpx.HTTPError) as exc:
            yield f"data: {json.dumps({'event': 'error', 'detail': str(exc)})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
