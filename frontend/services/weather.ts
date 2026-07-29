import { Weather, WeatherForecast } from '@/types';
import { StorageService } from './storage';
import * as Location from 'expo-location';

const API_KEY = '15d51051a1cbc9ef55e4673293ab9f10';

interface OpenWeatherResponse {
  main?: { temp?: number; feels_like?: number; humidity?: number };
  weather?: { main?: string; description?: string; icon?: string }[];
  wind?: { speed?: number };
  rain?: { '1h'?: number; '3h'?: number };
  sys?: { sunrise?: number; sunset?: number };
  name?: string;
}

interface OpenWeatherForecastResponse {
  list?: {
    dt_txt: string;
    main?: { temp?: number; feels_like?: number; humidity?: number };
    wind?: { speed?: number };
    weather?: { main?: string; description?: string; icon?: string }[];
    rain?: { '3h'?: number };
    clouds?: { all?: number };
  }[];
}

export class WeatherService {
  private static readonly WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5';

  /** Fetch user location safely */
  static async getUserLocation(): Promise<{ lat: number; lon: number; locationName: string }> {
    try {
      const user = await StorageService.getUser();
      if (user?.location) {
        return {
          lat: user.location.latitude,
          lon: user.location.longitude,
          locationName: user.location.address || 'Current Location',
        };
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return { lat: 0, lon: 0, locationName: 'Permission Denied' };

      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const latitude = loc.coords.latitude;
      const longitude = loc.coords.longitude;

      let locationName = 'Current Location';
      try {
        const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (addresses.length > 0) {
          const place = addresses[0];
          const area = place.name || place.subregion || place.city || place.region;
          const district = place.district || place.city || place.region;
          locationName =
            area && district ? (area === district ? area : `${area}, ${district}`) : area || district || 'Unknown Location';
        }
      } catch (error) {
        console.error('Reverse geocoding failed:', error);
      }

      if (user) {
        await StorageService.saveUser({
          ...user,
          location: { latitude, longitude, address: locationName },
        });
      }

      return { lat: latitude, lon: longitude, locationName };
    } catch (error) {
      console.error('getUserLocation error:', error);
      return { lat: 0, lon: 0, locationName: 'Location unavailable' };
    }
  }

  /** Fetch current weather safely */
  static async getCurrentWeather(lat: number, lon: number): Promise<Weather> {
    try {
      const response = await fetch(
        `${this.WEATHER_API_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
      );
      if (!response.ok) throw new Error('Weather API error');

      const data = (await response.json()) as OpenWeatherResponse;
      const forecast = await this.getWeatherForecast(lat, lon);

      const now = Math.floor(Date.now() / 1000);
      const weather: Weather = {
        temperature: data.main?.temp ?? 28,
        humidity: data.main?.humidity ?? 50,
        rainfall: data.rain?.['1h'] ?? 0,
        windSpeed: data.wind?.speed ?? 0,
        condition: data.weather?.[0]?.main ?? 'Clear',
        locationName: data.name ?? 'Unknown Location',
        forecast,
        feelsLike: data.main?.feels_like ?? 28,
        sunrise: data.sys?.sunrise ?? now,
        sunset: data.sys?.sunset ?? now + 43200,
      };

      await StorageService.saveWeather(weather);
      return weather;
    } catch (error) {
      console.error('getCurrentWeather error:', error);
      const cached = await StorageService.getWeather();
      if (cached) return cached;

      const now = Math.floor(Date.now() / 1000);
      return {
        temperature: 28,
        humidity: 65,
        rainfall: 2.5,
        windSpeed: 12,
        condition: 'Clear',
        locationName: 'Unknown Location',
        forecast: [],
        feelsLike: 30,
        sunrise: now,
        sunset: now + 43200,
      };
    }
  }

  /** Fetch weather forecast safely */
  static async getWeatherForecast(lat: number, lon: number): Promise<WeatherForecast[]> {
    try {
      const response = await fetch(
        `${this.WEATHER_API_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
      );
      if (!response.ok) throw new Error('Forecast API error');

      const data = (await response.json()) as OpenWeatherForecastResponse;
      if (!data.list) return [];

      return data.list.map((item) => ({
        dateTime: item.dt_txt,
        temperature: item.main?.temp ?? 28,
        feelsLike: item.main?.feels_like ?? 28,
        humidity: item.main?.humidity ?? 50,
        windSpeed: item.wind?.speed ?? 0,
        condition: item.weather?.[0]?.main ?? 'Clear',
        description: item.weather?.[0]?.description ?? 'Clear sky',
        rainfall: item.rain?.['3h'] ?? 0,
        cloudiness: item.clouds?.all ?? 0,
        icon: item.weather?.[0]?.icon ?? '01d',
      }));
    } catch (error) {
      console.error('getWeatherForecast error:', error);
      return [];
    }
  }
}
