from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime
from typing import Any

from psycopg.rows import dict_row
from psycopg_pool import AsyncConnectionPool


class ScanStore:
    """Stores YOLO leaf scans in PostgreSQL/Supabase keyed by scan_id and session_id."""

    def __init__(self, *, pg_pool: AsyncConnectionPool) -> None:
        self._pg_pool = pg_pool

    async def ensure_schema(self) -> None:
        """Create scans and advice_runs tables in PostgreSQL/Supabase if missing."""
        async with self._pg_pool.connection() as conn, conn.cursor() as cur:
            await cur.execute(
                """
                CREATE TABLE IF NOT EXISTS scans (
                    scan_id TEXT PRIMARY KEY,
                    session_id TEXT NOT NULL,
                    label TEXT NOT NULL,
                    detections JSONB NOT NULL,
                    max_confidence DOUBLE PRECISION NOT NULL,
                    needs_clarification BOOLEAN NOT NULL,
                    image_url TEXT NOT NULL DEFAULT '',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_scans_session_created
                    ON scans (session_id, created_at DESC);
                ALTER TABLE scans
                    ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

                CREATE TABLE IF NOT EXISTS advice_runs (
                    id BIGSERIAL PRIMARY KEY,
                    session_id TEXT NOT NULL,
                    scan_id TEXT,
                    message TEXT NOT NULL,
                    detected_labels JSONB NOT NULL DEFAULT '[]'::jsonb,
                    intent TEXT,
                    tools_used JSONB NOT NULL DEFAULT '[]'::jsonb,
                    citations JSONB NOT NULL DEFAULT '[]'::jsonb,
                    response TEXT,
                    safety_notice TEXT,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_advice_runs_session_created
                    ON advice_runs (session_id, created_at DESC);
                """
            )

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
        scan_id = f"scan-{uuid.uuid4().hex[:12]}"
        created_at = datetime.now(UTC).isoformat()
        record = {
            "scan_id": scan_id,
            "session_id": session_id,
            "label": label,
            "detections": detections,
            "max_confidence": max_confidence,
            "needs_clarification": needs_clarification,
            "image_url": image_url,
            "created_at": created_at,
        }

        async with self._pg_pool.connection() as conn, conn.cursor() as cur:
            await cur.execute(
                """
                INSERT INTO scans (
                    scan_id, session_id, label, detections,
                    max_confidence, needs_clarification, image_url, created_at
                )
                VALUES (%s, %s, %s, %s::jsonb, %s, %s, %s, %s)
                """,
                (
                    scan_id,
                    session_id,
                    label,
                    json.dumps(detections),
                    float(max_confidence),
                    bool(needs_clarification),
                    image_url,
                    created_at,
                ),
            )
        return record

    async def get_scan(self, scan_id: str) -> dict[str, Any] | None:
        if not scan_id:
            return None
        async with (
            self._pg_pool.connection() as conn,
            conn.cursor(row_factory=dict_row) as cur,
        ):
            await cur.execute(
                """
                SELECT scan_id, session_id, label, detections,
                       max_confidence, needs_clarification, image_url, created_at
                FROM scans
                WHERE scan_id = %s
                """,
                (scan_id,),
            )
            row = await cur.fetchone()
            return self._pg_row_to_dict(row) if row else None

    async def get_latest_for_session(self, session_id: str) -> dict[str, Any] | None:
        if not session_id:
            return None
        async with (
            self._pg_pool.connection() as conn,
            conn.cursor(row_factory=dict_row) as cur,
        ):
            await cur.execute(
                """
                SELECT scan_id, session_id, label, detections,
                       max_confidence, needs_clarification, image_url, created_at
                FROM scans
                WHERE session_id = %s
                ORDER BY created_at DESC
                LIMIT 1
                """,
                (session_id,),
            )
            row = await cur.fetchone()
            return self._pg_row_to_dict(row) if row else None

    @staticmethod
    def _pg_row_to_dict(row: dict[str, Any]) -> dict[str, Any]:
        created_at = row["created_at"]
        return {
            "scan_id": row["scan_id"],
            "session_id": row["session_id"],
            "label": row["label"],
            "detections": row["detections"],
            "max_confidence": float(row["max_confidence"]),
            "needs_clarification": bool(row["needs_clarification"]),
            "image_url": row.get("image_url") or "",
            "created_at": created_at.isoformat() if hasattr(created_at, "isoformat") else str(created_at),
        }
