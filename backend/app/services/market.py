from __future__ import annotations

import time
from typing import Any

import httpx

from app.core.config import Settings

# Public sample key from data.gov.in docs (caps results at 10 records per request).
_SAMPLE_KEY = "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b"


class MarketService:
    """Client for data.gov.in Agmarknet daily mandi prices with TTL caching."""

    def __init__(self, http_client: httpx.AsyncClient, settings: Settings) -> None:
        self._http = http_client
        self._settings = settings
        self._cache: dict[tuple[Any, ...], tuple[float, dict[str, Any]]] = {}

    async def get_market_prices(
        self,
        *,
        state: str = "",
        district: str = "",
        market: str = "",
        commodity: str = "",
        variety: str = "",
        grade: str = "",
        limit: int = 20,
        offset: int = 0,
    ) -> dict[str, Any]:
        api_key = (self._settings.data_gov_api_key or _SAMPLE_KEY).strip()
        effective_limit = min(limit, 10) if api_key == _SAMPLE_KEY else limit

        cache_key = (
            state.strip().lower(),
            district.strip().lower(),
            market.strip().lower(),
            commodity.strip().lower(),
            variety.strip().lower(),
            grade.strip().lower(),
            effective_limit,
            offset,
        )
        now = time.monotonic()
        cached = self._cache.get(cache_key)
        if cached and now - cached[0] < self._settings.cache_ttl_seconds:
            return {**cached[1], "cached": True}

        params: dict[str, Any] = {
            "api-key": api_key,
            "format": "json",
            "offset": offset,
            "limit": effective_limit,
        }
        # Exact OAS parameter names from data.gov.in resource 9ef84268-d588-465a-a308-a864a43d0070.
        if state.strip():
            params["filters[state.keyword]"] = state.strip()
        if district.strip():
            params["filters[district]"] = district.strip()
        if market.strip():
            params["filters[market]"] = market.strip()
        if commodity.strip():
            params["filters[commodity]"] = commodity.strip()
        if variety.strip():
            params["filters[variety]"] = variety.strip()
        if grade.strip():
            params["filters[grade]"] = grade.strip()

        response = await self._http.get(
            self._settings.data_gov_api_url,
            params=params,
            timeout=self._settings.http_timeout_seconds,
        )
        response.raise_for_status()
        payload = response.json()

        raw_records = payload.get("records") or []
        records = [
            {
                "crop": str(item.get("commodity", "")),
                "variety": str(item.get("variety", "")),
                "grade": str(item.get("grade", "")),
                "min_price": str(item.get("min_price", "")),
                "max_price": str(item.get("max_price", "")),
                "price": str(item.get("modal_price", "")),
                "unit": "₹/quintal",
                "market": str(item.get("market", "")),
                "district": str(item.get("district", "")),
                "state": str(item.get("state", "")),
                "arrival_date": str(item.get("arrival_date", "")),
            }
            for item in raw_records
        ]

        result = {
            "records": records,
            "total": int(payload.get("total", len(records)) or len(records)),
            "source": "data.gov.in",
            "cached": False,
        }
        self._cache[cache_key] = (now, result)
        return result
