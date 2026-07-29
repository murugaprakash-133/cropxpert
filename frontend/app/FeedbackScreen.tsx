import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as FileSystem from "expo-file-system";
import * as Audio from "expo-av";
import { StorageService } from "@/services/storage";
import { User } from "@/types";

const FeedbackForm: React.FC = () => {
  const router = useRouter();
  const [feedback, setFeedback] = useState<string>("");
  const [rating, setRating] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);

  // Voice recording
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);

  const emojis: string[] = ["😡", "😕", "😐", "😊", "😍"];

  useEffect(() => {
    const loadUser = async () => {
      const storedUser = await StorageService.getUser();
      if (storedUser) setUser(storedUser);
    };
    loadUser();
  }, []);

  // Start recording
  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync?.();
      if (status !== "granted") {
        Alert.alert(
          "Permission required",
          "Please allow microphone access to record feedback."
        );
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const newRecording = new Audio.Recording();
      await newRecording.prepareToRecordAsync(
        Audio.RECORDING_OPTIONS_PRESET_HIGH_QUALITY
      );
      await newRecording.startAsync();
      setRecording(newRecording);
      setIsRecording(true);
    } catch (err) {
      console.error("Failed to start recording", err);
      Alert.alert("Error", "Could not start recording. Try again on a device.");
    }
  };

  const stopRecording = async () => {
    try {
      if (!recording) return;
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecordedUri(uri);
      setRecording(null);
      setIsRecording(false);
    } catch (err) {
      console.error("Failed to stop recording", err);
      Alert.alert("Error", "Failed to stop recording.");
    }
  };

  const toggleRecording = () => {
    if (isRecording) stopRecording();
    else startRecording();
  };

  const handleSubmit = async () => {
    if (!feedback.trim() && !recordedUri) {
      Alert.alert("Error", "Please provide feedback or record a voice note.");
      return;
    }

    if (rating === 0) {
      Alert.alert("Error", "Please provide a rating.");
      return;
    }

    if (!user) {
      Alert.alert("Error", "User not found. Please register first.");
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();

      // Append text feedback only if no audio
      if (!recordedUri) {
        formData.append("content", feedback);
      }

      formData.append("rating", rating.toString());
      formData.append("user", JSON.stringify(user));

      // Append audio file if recorded
      if (recordedUri) {
        const filename = recordedUri.split("/").pop() || "recording.m4a";
        formData.append("content", {
          uri: recordedUri,
          type: "audio/m4a",
          name: filename,
        } as any);
      }

      const response = await fetch(
        "https://9af24907f70b.ngrok-free.app/api/feedback",
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Failed: ${errText}`);
      }

      const data = await response.json();
      console.log("Feedback submitted:", data);

      Alert.alert("Thank You!", "Your feedback has been submitted.");
      setFeedback("");
      setRating(0);
      setRecordedUri(null);
    } catch (err: any) {
      console.error("Feedback error:", err);
      Alert.alert(
        "Error",
        err.message || "Could not send feedback. Please try again later."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={28} color="white" />
      </TouchableOpacity>

      <Text style={styles.title}>Farmer Feedback</Text>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type your feedback..."
          placeholderTextColor="#aaa"
          value={feedback}
          onChangeText={setFeedback}
          multiline
        />
        <TouchableOpacity style={styles.micButton} onPress={toggleRecording}>
          <Ionicons
            name={isRecording ? "stop-circle" : "mic"}
            size={24}
            color="white"
          />
        </TouchableOpacity>
      </View>

      {recordedUri && !isRecording && (
        <Text style={styles.recordingLabel}>Voice note recorded ✅</Text>
      )}

      <Text style={styles.subtitle}>Rate Your Experience</Text>
      <View style={styles.emojiContainer}>
        {emojis.map((emoji, index) => (
          <TouchableOpacity key={index} onPress={() => setRating(index + 1)}>
            <Text
              style={[
                styles.emoji,
                rating === index + 1 && styles.selectedEmoji,
              ]}
            >
              {emoji}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.submitButton, loading && { opacity: 0.6 }]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.submitText}>Submit Feedback</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.footerNote}>🌱 Your voice helps us grow better crops!</Text>
    </View>
  );
};

export default FeedbackForm;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 20, justifyContent: "center" },
  backButton: { position: "absolute", top: 50, left: 20, zIndex: 10 },
  title: { fontSize: 28, fontWeight: "bold", color: "white", marginBottom: 30, textAlign: "center" },
  inputContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#1a1a1a", borderRadius: 12, paddingHorizontal: 10, marginBottom: 20 },
  input: { flex: 1, color: "white", fontSize: 16, paddingVertical: 10 },
  micButton: { backgroundColor: "#444", padding: 8, borderRadius: 50, marginLeft: 8 },
  recordingLabel: { color: "#0f0", marginBottom: 10, textAlign: "center" },
  subtitle: { fontSize: 18, fontWeight: "600", color: "white", marginBottom: 10, textAlign: "center" },
  emojiContainer: { flexDirection: "row", justifyContent: "space-around", marginBottom: 30 },
  emoji: { fontSize: 35, opacity: 0.5 },
  selectedEmoji: { opacity: 1, transform: [{ scale: 1.3 }] },
  submitButton: { backgroundColor: "#00c853", paddingVertical: 14, borderRadius: 12, alignItems: "center", marginBottom: 20 },
  submitText: { color: "white", fontSize: 18, fontWeight: "bold" },
  footerNote: { color: "#bbb", textAlign: "center", marginTop: 10, fontStyle: "italic" },
});
