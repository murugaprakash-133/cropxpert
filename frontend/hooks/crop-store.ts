import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useCallback, useEffect, useState } from 'react';
import { Crop, CropNote, DayNote } from '@/types/crop';

const STORAGE_KEY = 'crop_calendar_data';
const DAY_NOTES_STORAGE_KEY = 'crop_calendar_day_notes';

const CROP_COLORS = [
  '#4CAF50', // Green
  '#2196F3', // Blue
  '#FF9800', // Orange
  '#9C27B0', // Purple
  '#F44336', // Red
  '#00BCD4', // Cyan
  '#FFEB3B', // Yellow
  '#795548', // Brown
];

export const [CropProvider, useCrops] = createContextHook(() => {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [dayNotes, setDayNotes] = useState<DayNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load crops and day notes from storage
  useEffect(() => {
    const loadData = async () => {
      try {
        const [cropsStored, dayNotesStored] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(DAY_NOTES_STORAGE_KEY)
        ]);
        
        if (cropsStored) {
          setCrops(JSON.parse(cropsStored));
        }
        
        if (dayNotesStored) {
          setDayNotes(JSON.parse(dayNotesStored));
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // Save crops to storage
  const saveCrops = useCallback(async (newCrops: Crop[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newCrops));
      setCrops(newCrops);
    } catch (error) {
      console.error('Failed to save crops:', error);
    }
  }, []);

  // Save day notes to storage
  const saveDayNotes = useCallback(async (newDayNotes: DayNote[]) => {
    try {
      await AsyncStorage.setItem(DAY_NOTES_STORAGE_KEY, JSON.stringify(newDayNotes));
      setDayNotes(newDayNotes);
    } catch (error) {
      console.error('Failed to save day notes:', error);
    }
  }, []);

  const addCrop = useCallback((name: string, sowingDate: string, harvestDate: string) => {
    const newCrop: Crop = {
      id: Date.now().toString(),
      name,
      sowingDate,
      harvestDate,
      notes: [],
      color: CROP_COLORS[crops.length % CROP_COLORS.length],
    };
    const updatedCrops = [...crops, newCrop];
    saveCrops(updatedCrops);
  }, [crops, saveCrops]);

  const addNoteToCrop = useCallback((cropId: string, text: string, isVoiceNote = false) => {
    const note: CropNote = {
      id: Date.now().toString(),
      text,
      date: new Date().toISOString(),
      isVoiceNote,
    };
    
    const updatedCrops = crops.map(crop => 
      crop.id === cropId 
        ? { ...crop, notes: [...crop.notes, note] }
        : crop
    );
    saveCrops(updatedCrops);
  }, [crops, saveCrops]);

  const deleteCrop = useCallback((cropId: string) => {
    const updatedCrops = crops.filter(crop => crop.id !== cropId);
    saveCrops(updatedCrops);
  }, [crops, saveCrops]);

  const addDayNote = useCallback((date: string, text: string, isVoiceNote = false) => {
    const newNote: DayNote = {
      id: Date.now().toString(),
      date,
      text,
      isVoiceNote,
      createdAt: new Date().toISOString(),
    };
    
    const updatedDayNotes = [...dayNotes, newNote];
    saveDayNotes(updatedDayNotes);
  }, [dayNotes, saveDayNotes]);

  const deleteDayNote = useCallback((noteId: string) => {
    const updatedDayNotes = dayNotes.filter(note => note.id !== noteId);
    saveDayNotes(updatedDayNotes);
  }, [dayNotes, saveDayNotes]);

  const getDayNotes = useCallback((date: string) => {
    return dayNotes.filter(note => note.date === date);
  }, [dayNotes]);

  return {
    crops,
    dayNotes,
    isLoading,
    addCrop,
    addNoteToCrop,
    deleteCrop,
    addDayNote,
    deleteDayNote,
    getDayNotes,
  };
});