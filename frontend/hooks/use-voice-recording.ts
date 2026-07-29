import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';

export const useVoiceRecording = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);

  // Start recording
  const startRecording = useCallback(async () => {
    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }

      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        console.error('Audio permission not granted');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(newRecording);
      setIsRecording(true);
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  }, []);

  // Stop recording and save locally
  const stopRecording = useCallback(async (dateKey?: string) => {
    if (!recording) return null;

    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();

      const uri = recording.getURI();
      if (!uri) return null;

      // Save to local file system per date
      if (dateKey) {
        const dir = `${FileSystem.documentDirectory}voiceNotes/`;
        await FileSystem.makeDirectoryAsync(dir, { intermediates: true });

        const fileName = `${dir}${dateKey}_${Date.now()}.m4a`;
        await FileSystem.copyAsync({ from: uri, to: fileName });
        console.log('Saved voice note at:', fileName);
        setRecording(null);
        return fileName;
      }

      setRecording(null);
      return uri;
    } catch (error) {
      console.error('Failed to stop recording:', error);
      return null;
    }
  }, [recording]);

  // Optional: Transcribe
  const transcribeAudio = useCallback(async (uri: string) => {
    setIsTranscribing(true);
    try {
      // Send audio file to your transcription API here
      return null;
    } finally {
      setIsTranscribing(false);
    }
  }, []);

  return {
    isRecording,
    isTranscribing,
    startRecording,
    stopRecording,
    transcribeAudio,
  };
};
