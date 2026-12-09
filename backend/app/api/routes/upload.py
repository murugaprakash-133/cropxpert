import os
from typing import Annotated

from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool

from app.schemas.diagnosis import UploadResponse
from app.services.vision import decode_and_resize_image, run_yolo_inference

router = APIRouter(tags=["diagnostics"])


@router.post("/upload", response_model=UploadResponse)
async def upload_leaf_image(
    request: Request,
    file: Annotated[UploadFile, File(...)],
    session_id: Annotated[str | None, Form()] = None,
) -> UploadResponse:
    """Analyze a crop leaf photo with YOLOv8 and persist detections for follow-up chat."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No selected file")

    settings = request.app.state.settings
    raw_bytes = await file.read()
    if len(raw_bytes) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="Uploaded image exceeds size limit")

    try:
        image = decode_and_resize_image(raw_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    yolo_model = getattr(request.app.state, "yolo_model", None)
    if yolo_model is None:
        raise HTTPException(status_code=503, detail="Vision model is not loaded")

    result = await run_in_threadpool(
        run_yolo_inference,
        yolo_model,
        image,
        settings.yolo_confidence_threshold,
    )

    resolved_session = (session_id or "").strip() or f"srv-{os.urandom(8).hex()}"
    detections = result["detections"]
    max_confidence = float(result["max_confidence"])
    needs_clarification = (
        len(detections) == 0 or max_confidence < settings.clarification_confidence_threshold
    )

    image_url = ""
    storage_service = getattr(request.app.state, "storage_service", None)
    if storage_service is not None and storage_service.enabled:
        image_url = await storage_service.upload_scan_image(
            image_bytes=raw_bytes,
            session_id=resolved_session,
        )

    scan_record = await request.app.state.scan_store.save_scan(
        session_id=resolved_session,
        label=result["label"],
        detections=detections,
        max_confidence=max_confidence,
        needs_clarification=needs_clarification,
        image_url=image_url,
    )

    return UploadResponse(
        scan_id=scan_record["scan_id"],
        session_id=resolved_session,
        image=result["image_base64"],
        label=result["label"],
        detections=detections,
        max_confidence=max_confidence,
        needs_clarification=needs_clarification,
    )
