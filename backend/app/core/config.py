from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "CropXpert Agronomy API"
    app_version: str = "0.2.0"
    debug: bool = False

    # LLM (Groq)
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    llm_temperature: float = 0.3

    # Vision (YOLO)
    yolo_model_path: str = str(BACKEND_ROOT / "assets" / "best.pt")
    yolo_confidence_threshold: float = 0.4
    clarification_confidence_threshold: float = Field(
        default=0.6, validation_alias="CONFIDENCE_THRESHOLD"
    )
    max_upload_bytes: int = 10 * 1024 * 1024

    # External APIs
    open_meteo_url: str = "https://api.open-meteo.com/v1/forecast"
    data_gov_api_url: str = (
        "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
    )
    data_gov_api_key: str = ""
    http_timeout_seconds: float = 12.0
    cache_ttl_seconds: int = 300

    # Persistence (PostgreSQL / Supabase)
    database_url: str = ""
    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_storage_bucket: str = "leaf-scans"

    # CORS
    cors_origins: list[str] = ["*"]

    # Optional Twilio Alerts
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_from_number: str = ""


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
