import React, { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import { Audio } from "expo-av";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export default function VoiceChatScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);

  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (messages.length) {
      flatListRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages]);

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) return;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(
        Audio.RECORDING_OPTIONS_PRESET_HIGH_QUALITY
      );
      await recording.startAsync();
      setRecording(recording);
    } catch (error) {
      console.error("Failed to start recording:", error);
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);

      if (uri) {
        // Send the audio file to your backend or LiveKit server for AI processing
        const response = await sendAudioToServer(uri);
        handleVoiceResult(response);
      }
    } catch (error) {
      console.error("Failed to stop recording:", error);
    }
  };

  // Example: send audio file to backend (replace with your own API)
  const sendAudioToServer = async (uri: string) => {
    const formData = new FormData();
    formData.append("file", {
      uri,
      name: "voice.wav",
      type: "audio/wav",
    } as any);

    const res = await fetch("https://your-backend.com/voice-ai", {
      method: "POST",
      body: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    // Expect backend to return: "user message → AI response"
    const text = await res.text();
    return text;
  };

  const handleVoiceResult = (text: string) => {
    const [user, ai] = text.split("→").map((s) => s.trim());

    if (user) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString() + "-u", role: "user", text: user },
      ]);
    }
    if (ai) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString() + "-a", role: "assistant", text: ai },
      ]);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View
      style={[
        styles.bubble,
        item.role === "user" ? styles.userBubble : styles.aiBubble,
      ]}
    >
      <Text style={styles.bubbleText}>{item.text}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.chat}
      />

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.recordButton, recording ? styles.recording : null]}
          onPressIn={startRecording}
          onPressOut={stopRecording}
        >
          <Text style={styles.recordButtonText}>
            {recording ? "Recording..." : "Hold to Talk"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  chat: { padding: 16, paddingBottom: 100 },
  bubble: {
    padding: 12,
    marginVertical: 6,
    maxWidth: "75%",
    borderRadius: 16,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: "#3b82f6",
  },
  aiBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#1e1e1e",
  },
  bubbleText: { color: "#fff", fontSize: 16 },
  footer: {
    position: "absolute",
    bottom: 20,
    width: "100%",
    alignItems: "center",
  },
  recordButton: {
    width: 150,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#3b82f6",
    justifyContent: "center",
    alignItems: "center",
  },
  recording: {
    backgroundColor: "#ef4444",
  },
  recordButtonText: { color: "#fff", fontWeight: "bold" },
});
