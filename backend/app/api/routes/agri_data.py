import httpx
from fastapi import APIRouter, HTTPException, Query, Request

from app.schemas.external import MarketPricesResponse, WeatherResponse

router = APIRouter(tags=["agri-data"])


@router.get("/weather", response_model=WeatherResponse)
async def get_weather(
    request: Request,
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
    location_name: str = Query(default=""),
) -> WeatherResponse:
    """Return normalized current weather and forecast from Open-Meteo."""
    try:
        data = await request.app.state.weather_service.get_weather(
            lat=lat, lon=lon, location_name=location_name
        )
        return WeatherResponse(**data)
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"Open-Meteo request failed: {exc}") from exc


@router.get("/market-prices", response_model=MarketPricesResponse)
async def get_market_prices(
    request: Request,
    state: str = Query(default=""),
    district: str = Query(default=""),
    market: str = Query(default=""),
    commodity: str = Query(default=""),
    variety: str = Query(default=""),
    grade: str = Query(default=""),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> MarketPricesResponse:
    """Proxy data.gov.in Agmarknet daily mandi prices using server-side filtering."""
    try:
        data = await request.app.state.market_service.get_market_prices(
            state=state,
            district=district,
            market=market,
            commodity=commodity,
            variety=variety,
            grade=grade,
            limit=limit,
            offset=offset,
        )
        return MarketPricesResponse(**data)
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=502, detail=f"data.gov.in market API request failed: {exc}"
        ) from exc
