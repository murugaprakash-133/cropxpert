import AsyncStorage from '@react-native-async-storage/async-storage';
import { StorageService } from './storage';

const SESSION_KEY = '@agronomy_session_id';

export async function getOrCreateSessionId(preferred?: string): Promise<string> {
  if (preferred && preferred.trim()) {
    await AsyncStorage.setItem(SESSION_KEY, preferred.trim());
    return preferred.trim();
  }
  const existing = await AsyncStorage.getItem(SESSION_KEY);
  if (existing && existing.trim()) {
    return existing;
  }
  const created = `mobile-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  await AsyncStorage.setItem(SESSION_KEY, created);
  return created;
}

export async function buildChatContextPayload(language: 'en' | 'pa' = 'en') {
  const [user, weather, rawCalendarCrops] = await Promise.all([
    StorageService.getUser(),
    StorageService.getWeather(),
    AsyncStorage.getItem('crop_calendar_data'),
  ]);

  let calendarCrops: { name: string; sowing_date?: string; harvest_date?: string }[] = [];
  if (rawCalendarCrops) {
    try {
      const parsed = JSON.parse(rawCalendarCrops);
      if (Array.isArray(parsed)) {
        calendarCrops = parsed.map((c: any) => ({
          name: c.name,
          sowing_date: c.sowingDate,
          harvest_date: c.harvestDate,
        }));
      }
    } catch {
      calendarCrops = [];
    }
  }

  const profileCrops = (user?.farmDetails?.crops || []).map((name) => ({ name }));
  const mergedCrops = calendarCrops.length > 0 ? calendarCrops : profileCrops;

  return {
    language,
    location: user?.location
      ? {
          latitude: user.location.latitude,
          longitude: user.location.longitude,
          address: user.location.address || '',
        }
      : undefined,
    crop_context: {
      crops: mergedCrops,
      soil_type: user?.farmDetails?.soilType || '',
      farm_size: user?.farmDetails?.size || undefined,
    },
    weather_context: weather
      ? {
          temperature: weather.temperature,
          humidity: weather.humidity,
          rainfall: weather.rainfall,
          windSpeed: weather.windSpeed,
          condition: weather.condition,
        }
      : '',
  };
}
