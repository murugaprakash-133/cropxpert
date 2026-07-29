import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Advisory, DiagnosisResult, Weather, MarketPrice } from '@/types';

const KEYS = {
  USER: '@user',
  ADVISORIES: '@advisories',
  DIAGNOSES: '@diagnoses',
  WEATHER: '@weather',
  MARKET_PRICES: '@marketPrices',
  OFFLINE_QUEUE: '@offlineQueue',
};

export class StorageService {
  // User data
  static async saveUser(user: User): Promise<void> {
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
  }

  static async getUser(): Promise<User | null> {
    const userData = await AsyncStorage.getItem(KEYS.USER);
    return userData ? JSON.parse(userData) : null;
  }

  // Advisories
  static async saveAdvisories(advisories: Advisory[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.ADVISORIES, JSON.stringify(advisories));
  }

  static async getAdvisories(): Promise<Advisory[]> {
    const data = await AsyncStorage.getItem(KEYS.ADVISORIES);
    return data ? JSON.parse(data) : [];
  }

  // Diagnoses
  static async saveDiagnosis(diagnosis: DiagnosisResult): Promise<void> {
    const existing = await this.getDiagnoses();
    existing.unshift(diagnosis);
    await AsyncStorage.setItem(KEYS.DIAGNOSES, JSON.stringify(existing));
  }

  static async getDiagnoses(): Promise<DiagnosisResult[]> {
    const data = await AsyncStorage.getItem(KEYS.DIAGNOSES);
    return data ? JSON.parse(data) : [];
  }

  // Weather
  static async saveWeather(weather: Weather): Promise<void> {
    await AsyncStorage.setItem(KEYS.WEATHER, JSON.stringify(weather));
  }

  static async getWeather(): Promise<Weather | null> {
    const data = await AsyncStorage.getItem(KEYS.WEATHER);
    return data ? JSON.parse(data) : null;
  }

  // Market prices
  static async saveMarketPrices(prices: MarketPrice[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.MARKET_PRICES, JSON.stringify(prices));
  }

  static async getMarketPrices(): Promise<MarketPrice[]> {
    const data = await AsyncStorage.getItem(KEYS.MARKET_PRICES);
    return data ? JSON.parse(data) : [];
  }

  // Offline queue
  static async addToOfflineQueue(action: any): Promise<void> {
    const queue = await this.getOfflineQueue();
    queue.push({ ...action, timestamp: Date.now() });
    await AsyncStorage.setItem(KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
  }

  static async getOfflineQueue(): Promise<any[]> {
    const data = await AsyncStorage.getItem(KEYS.OFFLINE_QUEUE);
    return data ? JSON.parse(data) : [];
  }

  static async clearOfflineQueue(): Promise<void> {
    await AsyncStorage.setItem(KEYS.OFFLINE_QUEUE, JSON.stringify([]));
  }
}