import createContextHook from '@nkzw/create-context-hook';
import { Audio, AVPlaybackStatus } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Recording } from '@/types/recording';

const RECORDINGS_STORAGE_KEY = 'voice_recordings';

export const [RecordingProvider, useRecording] = createContextHook(() => {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [currentRecording, setCurrentRecording] = useState<Audio.Recording | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [currentSound, setCurrentSound] = useState<Audio.Sound | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadRecordings = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(RECORDINGS_STORAGE_KEY);
      if (stored) {
        setRecordings(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Failed to load recordings:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecordings();
  }, [loadRecordings]);

  // recording timer
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const saveRecordings = useCallback(async (newRecordings: Recording[]) => {
    if (!Array.isArray(newRecordings)) return;
    try {
      await AsyncStorage.setItem(RECORDINGS_STORAGE_KEY, JSON.stringify(newRecordings));
      setRecordings(newRecordings);
    } catch (error) {
      console.error('Failed to save recordings:', error);
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }

      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        alert('Permission to access microphone is required!');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);

      await recording.startAsync();
      setCurrentRecording(recording);
      setIsRecording(true);
      setRecordingDuration(0);
    } catch (error) {
      console.error('Failed to start recording:', error);
      alert('Failed to start recording');
    }
  }, []);

  const stopRecording = useCallback(async (forDate?: Date, title?: string) => {
    if (!currentRecording) return;

    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      // ✅ Prevent double unload
      const status = await currentRecording.getStatusAsync();
      if (status.isRecording) {
        await currentRecording.stopAndUnloadAsync();
      }

      const uri = currentRecording.getURI();
      if (uri) {
        // ✅ Always ensure it's a Date
        const rawDate = forDate instanceof Date ? forDate : new Date();
        const recordingDate = new Date(rawDate);

        const newRecording: Recording = {
          id: Date.now().toString(),
          uri,
          name: title || `Recording ${recordings.length + 1}`,
          duration: recordingDuration,
          createdAt: new Date().toISOString(),
          type: 'audio',
          date: recordingDate.toISOString().split('T')[0], // YYYY-MM-DD
        };

        const updatedRecordings = [newRecording, ...recordings];
        await saveRecordings(updatedRecordings);
      }

      setCurrentRecording(null);
      setIsRecording(false);
      setRecordingDuration(0);

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });
    } catch (error) {
      console.error('Failed to stop recording:', error);
      alert('Failed to stop recording');
    }
  }, [currentRecording, recordings, recordingDuration, saveRecordings]);

  const playRecording = useCallback(async (recording: Recording) => {
    try {
      if (recording.type === 'text' || !recording.uri) {
        console.log('Cannot play text note');
        return;
      }

      if (currentSound) {
        await currentSound.unloadAsync();
      }

      if (Platform.OS !== 'web') {
        await Haptics.selectionAsync();
      }

      const { sound } = await Audio.Sound.createAsync({ uri: recording.uri });
      setCurrentSound(sound);
      setPlayingId(recording.id);

      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingId(null);
          sound.unloadAsync();
          setCurrentSound(null);
        }
      });

      await sound.playAsync();
    } catch (error) {
      console.error('Failed to play recording:', error);
      alert('Failed to play recording');
    }
  }, [currentSound]);

  const stopPlayback = useCallback(async () => {
    if (currentSound) {
      await currentSound.stopAsync();
      await currentSound.unloadAsync();
      setCurrentSound(null);
      setPlayingId(null);
    }
  }, [currentSound]);

  const deleteRecording = useCallback(async (id: string) => {
    if (!id?.trim()) return;
    if (Platform.OS !== 'web') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    
    const updatedRecordings = recordings.filter(r => r.id !== id);
    await saveRecordings(updatedRecordings);
  }, [recordings, saveRecordings]);

  const renameRecording = useCallback(async (id: string, newName: string) => {
    if (!id?.trim() || !newName?.trim()) return;
    const sanitizedName = newName.trim().slice(0, 100);
    const updatedRecordings = recordings.map(r => 
      r.id === id ? { ...r, name: sanitizedName } : r
    );
    await saveRecordings(updatedRecordings);
  }, [recordings, saveRecordings]);

  const addNoteForDate = useCallback(async (date: Date, noteData: { type: 'text'; title: string; content: string }) => {
    if (!noteData.title?.trim() || !noteData.content?.trim()) return;
    
    const sanitizedTitle = noteData.title.trim().slice(0, 100);
    const sanitizedContent = noteData.content.trim().slice(0, 5000);
    
    const newNote: Recording = {
      id: Date.now().toString(),
      name: sanitizedTitle,
      createdAt: new Date().toISOString(),
      type: 'text',
      content: sanitizedContent,
      date: date.toISOString().split('T')[0],
    };

    const updatedRecordings = [newNote, ...recordings];
    await saveRecordings(updatedRecordings);
  }, [recordings, saveRecordings]);

  return useMemo(() => ({
    recordings,
    isRecording,
    recordingDuration,
    playingId,
    isLoading,
    startRecording,
    stopRecording,
    playRecording,
    stopPlayback,
    deleteRecording,
    renameRecording,
    addNoteForDate,
  }), [
    recordings,
    isRecording,
    recordingDuration,
    playingId,
    isLoading,
    startRecording,
    stopRecording,
    playRecording,
    stopPlayback,
    deleteRecording,
    renameRecording,
    addNoteForDate,
  ]);
});
