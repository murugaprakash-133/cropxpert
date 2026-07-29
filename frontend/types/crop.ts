// @/types/crop.ts

export interface FarmDetails {
  size: number;            // in acres or hectares
  soilType: string;        // e.g., "Loamy", "Sandy"
  crops: Crop[];           // List of crops on the farm
}

export interface Note {
  id: string;
  text: string;
  date: string;            // ISO string
  isVoiceNote?: boolean;
  createdAt: string;       // ISO string
}

export interface DayNote {
  id: string;
  text: string;
  isVoiceNote?: boolean;
  createdAt: string;       // ISO string
}

export interface Crop {
  id: string;
  name: string;
  color: string;           // Hex color for UI
  sowingDate: string;      // ISO string
  harvestDate: string;     // ISO string
  notes: Note[];           // Notes related to this crop
}

export interface User {
  id: string;
  name: string;
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
  } | null;
  farmDetails: FarmDetails;
  language: string;
  createdAt: string;
}

export interface Advisory {
  id: string;
  title: string;
  content: string;
  category: 'weather' | 'fertilizer' | 'pest' | 'general';
  priority: 'high' | 'medium' | 'low';
  location: string;
  createdAt: string;
}
