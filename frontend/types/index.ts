export interface User {
  id: string;
  name: string;
  phone: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  farmDetails: {
    size: number;
    crops: string[];
    soilType: string;
  };
  language: 'en' | 'pa';
  createdAt: string;
}

export interface Weather {
  temperature: number;
  humidity: number;
  rainfall: number;
  windSpeed: number;
  condition: string;
  forecast: WeatherForecast[];
}

export interface WeatherForecast {
  date: string;
  temperature: { min: number; max: number; };
  condition: string;
  rainfall: number;
}

export interface Advisory {
  id: string;
  title: string;
  content: string;
  category: 'weather' | 'pest' | 'fertilizer' | 'irrigation' | 'harvest';
  priority: 'low' | 'medium' | 'high';
  location: string;
  createdAt: string;
}

export interface DiagnosisResult {
  id: string;
  imageUri: string;
  diagnosis: string;
  confidence: number;
  treatment: string;
  createdAt: string;
}

export interface MarketPrice {
  crop: string;
  price: number;
  unit: string;
  market: string;
  date: string;
}

export interface CommunityPost {
  id: string;
  userId: string;
  userName: string;
  content: string;
  images?: string[];
  likes: number;
  comments: Comment[];
  createdAt: string;
}

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  content: string;
  createdAt: string;
}