import React, { useState, useEffect, useRef } from "react";
import {
  TouchableOpacity,
  View,
  StyleSheet,
  ActivityIndicator,
  Animated,
} from "react-native";
import { Mic, MicOff } from "lucide-react-native";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import * as Speech from "expo-speech";
import CONFIG from "@/constants/config";

interface VoiceButtonProps {
  onVoiceResult?: (text: string) => void;
  size?: number;
}

export function VoiceButton({ onVoiceResult, size = 60 }: VoiceButtonProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation while recording
  useEffect(() => {
    if (isRecording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isRecording]);

  const speakResponse = (text: string) => {
    Speech.speak(text, {
      language: "en-US",
      pitch: 1.0,
      rate: 0.9,
    });
  };

  const handlePress = async () => {
    if (isRecording) {
      // Stop recording
      setIsRecording(false);
      setIsProcessing(true);

      if (recording) {
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        setRecording(null);

        if (uri) {
          await sendToBackend(uri);
        }
      }

      setIsProcessing(false);
      return;
    }

    // Start recording
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.error("Failed to start recording", err);
    }
  };

  const sendToBackend = async (uri: string) => {
    const formData = new FormData();
    formData.append("file", {
      uri,
      name: "voice.m4a",
      type: "audio/m4a",
    } as any);

    try {
      const response = await fetch(`${CONFIG.BACKEND_URL}/voice`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      const transcript = data.transcription;
      const aiText = data.text;

      onVoiceResult?.(`${transcript} → ${aiText}`);
      speakResponse(aiText);
    } catch (err) {
      console.error("Upload error:", err);
    }
  };

  const getButtonColor = () => {
    if (isProcessing) return "#f59e0b"; // amber
    if (isRecording) return "#ef4444"; // red
    return "#3b82f6"; // blue
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.button,
          {
            backgroundColor: getButtonColor(),
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
        onPress={handlePress}
        disabled={isProcessing}
      >
        {isProcessing ? (
          <ActivityIndicator color="white" />
        ) : (
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            {isRecording ? (
              <MicOff size={size * 0.4} color="white" />
            ) : (
              <Mic size={size * 0.4} color="white" />
            )}
          </Animated.View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  button: {
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
});
