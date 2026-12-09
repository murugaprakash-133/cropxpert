from __future__ import annotations

import logging
from contextlib import AsyncExitStack, asynccontextmanager
from typing import Any

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from langgraph.checkpoint.base import BaseCheckpointSaver
from psycopg_pool import AsyncConnectionPool

from app.ai.graph import AgronomyAssistant
from app.ai.persistence import create_checkpointer
from app.ai.retriever import AgronomyRetriever
from app.ai.tools import build_agronomy_tools
from app.api.routes import agri_data, alerts, chat, health, upload
from app.core.config import Settings, get_settings
from app.services.alerts import AlertService
from app.services.market import MarketService
from app.services.scan_store import ScanStore
from app.services.storage import SupabaseStorageService
from app.services.vision import load_yolo_model
from app.services.weather import WeatherService

logger = logging.getLogger(__name__)


def create_app(
    *,
    settings: Settings | None = None,
    load_vision: bool = True,
    pg_pool_override: AsyncConnectionPool | None = None,
    scan_store_override: Any = None,
    checkpointer_override: BaseCheckpointSaver[Any] | None = None,
) -> FastAPI:
    """Build and configure the FastAPI application backed by PostgreSQL/Supabase."""
    app_settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(fastapi_app: FastAPI):
        exit_stack = AsyncExitStack()
        fastapi_app.state.settings = app_settings

        http_client = await exit_stack.enter_async_context(httpx.AsyncClient())
        fastapi_app.state.http_client = http_client

        pg_pool = pg_pool_override
        if pg_pool is None:
            db_url = app_settings.database_url.strip()
            if not db_url:
                raise RuntimeError(
                    "Missing DATABASE_URL; configure your Supabase PostgreSQL connection string in backend/.env"
                )
            pg_pool = AsyncConnectionPool(
                conninfo=db_url,
                min_size=1,
                max_size=10,
                open=False,
                kwargs={"autocommit": True, "prepare_threshold": 0},
            )
            await pg_pool.open()
            exit_stack.push_async_callback(pg_pool.close)
        fastapi_app.state.pg_pool = pg_pool

        if load_vision:
            try:
                fastapi_app.state.yolo_model = load_yolo_model(app_settings.yolo_model_path)
            except Exception:
                logger.exception("Could not load YOLO model at startup")
                fastapi_app.state.yolo_model = None
        else:
            fastapi_app.state.yolo_model = None

        scan_store = scan_store_override or ScanStore(pg_pool=pg_pool)
        if scan_store_override is None:
            await scan_store.ensure_schema()

        storage_service = SupabaseStorageService(http_client=http_client, settings=app_settings)
        weather_service = WeatherService(http_client=http_client, settings=app_settings)
        market_service = MarketService(http_client=http_client, settings=app_settings)
        alert_service = AlertService(
            settings=app_settings,
            weather_service=weather_service,
            scan_store=scan_store,
        )

        retriever = AgronomyRetriever()
        tools = build_agronomy_tools(
            retriever=retriever,
            weather_service=weather_service,
            market_service=market_service,
        )
        checkpointer = checkpointer_override or await create_checkpointer(pg_pool=pg_pool)

        fastapi_app.state.scan_store = scan_store
        fastapi_app.state.storage_service = storage_service
        fastapi_app.state.weather_service = weather_service
        fastapi_app.state.market_service = market_service
        fastapi_app.state.alert_service = alert_service
        fastapi_app.state.checkpointer_backend = "postgres"
        fastapi_app.state.agronomy_assistant = AgronomyAssistant(
            settings=app_settings,
            retriever=retriever,
            tools=tools,
            checkpointer=checkpointer,
            pg_pool=pg_pool,
        )

        try:
            yield
        finally:
            await exit_stack.aclose()

    fastapi_app = FastAPI(
        title=app_settings.app_name,
        version=app_settings.app_version,
        lifespan=lifespan,
    )
    fastapi_app.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    fastapi_app.include_router(health.router)
    fastapi_app.include_router(upload.router)
    fastapi_app.include_router(chat.router)
    fastapi_app.include_router(agri_data.router)
    fastapi_app.include_router(alerts.router)
    return fastapi_app


app = create_app()
