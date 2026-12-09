from __future__ import annotations

import json
import logging
from datetime import UTC, datetime
from typing import Any

from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver
from psycopg import Error as PsycopgError
from psycopg_pool import AsyncConnectionPool

logger = logging.getLogger(__name__)


async def create_checkpointer(*, pg_pool: AsyncConnectionPool) -> AsyncPostgresSaver:
    """Create and initialize the PostgreSQL/Supabase LangGraph checkpointer."""
    saver = AsyncPostgresSaver(pg_pool)
    await saver.setup()
    return saver


async def save_advice_run(
    state: dict[str, Any],
    *,
    pg_pool: AsyncConnectionPool,
) -> None:
    """Persist an advisory audit record to PostgreSQL/Supabase."""
    created_at = datetime.now(UTC).isoformat()
    try:
        async with pg_pool.connection() as conn, conn.cursor() as cur:
            await cur.execute(
                """
                INSERT INTO advice_runs (
                    session_id, scan_id, message, detected_labels,
                    intent, tools_used, citations, response, safety_notice, created_at
                )
                VALUES (%s, %s, %s, %s::jsonb, %s, %s::jsonb, %s::jsonb, %s, %s, %s)
                """,
                (
                    state.get("session_id"),
                    state.get("scan_id"),
                    state.get("user_message"),
                    json.dumps(state.get("detected_labels", [])),
                    state.get("intent"),
                    json.dumps(state.get("tools_used", [])),
                    json.dumps(state.get("citations", [])),
                    state.get("final_response"),
                    state.get("safety_notice"),
                    created_at,
                ),
            )
    except PsycopgError:
        logger.exception("Could not persist advice run to PostgreSQL")
        raise
