from __future__ import annotations

import logging
import uuid

import httpx

from app.core.config import Settings

logger = logging.getLogger(__name__)


class SupabaseStorageService:
    """Uploads annotated leaf images to Supabase Storage when configured."""

    def __init__(self, http_client: httpx.AsyncClient, settings: Settings) -> None:
        self._http = http_client
        self._settings = settings

    @property
    def enabled(self) -> bool:
        return bool(
            self._settings.supabase_url.strip()
            and self._settings.supabase_service_role_key.strip()
        )

    async def upload_scan_image(
        self,
        *,
        image_bytes: bytes,
        session_id: str,
        content_type: str = "image/jpeg",
    ) -> str:
        """Upload scan JPEG bytes to Supabase Storage and return public/object URL or ''."""
        if not self.enabled or not image_bytes:
            return ""

        base_url = self._settings.supabase_url.rstrip("/")
        bucket = self._settings.supabase_storage_bucket.strip() or "leaf-scans"
        object_path = f"{session_id}/{uuid.uuid4().hex[:12]}.jpg"
        upload_url = f"{base_url}/storage/v1/object/{bucket}/{object_path}"

        try:
            response = await self._http.post(
                upload_url,
                content=image_bytes,
                headers={
                    "Authorization": f"Bearer {self._settings.supabase_service_role_key.strip()}",
                    "apikey": self._settings.supabase_service_role_key.strip(),
                    "Content-Type": content_type,
                    "x-upsert": "true",
                },
                timeout=self._settings.http_timeout_seconds,
            )
            response.raise_for_status()
            return f"{base_url}/storage/v1/object/public/{bucket}/{object_path}"
        except httpx.HTTPError:
            logger.exception("Supabase Storage upload failed; continuing without image URL")
            return ""
