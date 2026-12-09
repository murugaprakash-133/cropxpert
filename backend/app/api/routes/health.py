from fastapi import APIRouter, Request

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check(request: Request) -> dict[str, object]:
    """Report service readiness for YOLO, Groq configuration, and PostgreSQL."""
    settings = request.app.state.settings
    return {
        "status": "ok",
        "yolo_loaded": getattr(request.app.state, "yolo_model", None) is not None,
        "groq_configured": bool(settings.groq_api_key.strip()),
        "persistence": (
            "postgres" if getattr(request.app.state, "pg_pool", None) is not None else "disconnected"
        ),
        "checkpointer": getattr(request.app.state, "checkpointer_backend", "postgres"),
    }
