from pydantic import BaseModel


class WeatherForecastItem(BaseModel):
    """Hourly/3-hourly forecast point matching the Expo Weather UI."""

    dateTime: str
    temperature: float
    feelsLike: float
    humidity: int
    windSpeed: float
    condition: str
    description: str
    rainfall: float
    precipitationProbability: int = 0
    cloudiness: int = 0
    icon: str = "01d"


class WeatherResponse(BaseModel):
    """Normalized weather payload backed by Open-Meteo."""

    temperature: float
    humidity: int
    rainfall: float
    windSpeed: float
    condition: str
    locationName: str
    feelsLike: float
    sunrise: int
    sunset: int
    forecast: list[WeatherForecastItem]


class MarketPriceItem(BaseModel):
    """Normalized mandi price entry from data.gov.in."""

    crop: str
    variety: str = ""
    grade: str = ""
    min_price: str = ""
    max_price: str = ""
    price: str
    unit: str = "₹/quintal"
    market: str
    district: str = ""
    state: str = ""
    arrival_date: str = ""


class MarketPricesResponse(BaseModel):
    """Response wrapper for mandi price queries."""

    records: list[MarketPriceItem]
    total: int
    source: str = "data.gov.in"
    cached: bool = False
