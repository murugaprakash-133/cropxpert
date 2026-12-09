import { Weather, WeatherForecast } from '@/types';
import { StorageService } from './storage';
import * as Location from 'expo-location';
import { BASE_URL } from '@/app/config';

export class WeatherService {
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
            area && district
              ? area === district
                ? area
                : `${area}, ${district}`
              : area || district || 'Unknown Location';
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

  /** Fetch current weather & forecast via FastAPI Open-Meteo proxy */
  static async getCurrentWeather(
    lat: number,
    lon: number,
    locationName = ''
  ): Promise<Weather & { locationName?: string; feelsLike?: number; sunrise?: number; sunset?: number }> {
    try {
      const params = new URLSearchParams({
        lat: String(lat),
        lon: String(lon),
      });
      if (locationName) {
        params.set('location_name', locationName);
      }

      const response = await fetch(`${BASE_URL}/weather?${params.toString()}`);
      if (!response.ok) throw new Error(`Weather API error (${response.status})`);

      const weather = await response.json();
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
        rainfall: 0,
        windSpeed: 10,
        condition: 'Clear',
        locationName: locationName || 'Unknown Location',
        forecast: [],
        feelsLike: 29,
        sunrise: now,
        sunset: now + 43200,
      };
    }
  }

  /** Fetch forecast array from the unified backend weather endpoint */
  static async getWeatherForecast(lat: number, lon: number): Promise<WeatherForecast[]> {
    const weather = await this.getCurrentWeather(lat, lon);
    return weather.forecast || [];
  }
}
