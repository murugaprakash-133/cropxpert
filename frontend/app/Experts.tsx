import React, { useState, useEffect } from "react";
import { View, Text, TextInput, Image, TouchableOpacity, StyleSheet, Alert, ScrollView, Dimensions } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Audio } from "expo-av";
import { Ionicons, MaterialIcons, FontAwesome } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from "expo-router";

const { width } = Dimensions.get('window');

const CropExperts: React.FC = () => {
  const router = useRouter();

  const [textQuery, setTextQuery] = useState<string>("");
  const [image, setImage] = useState<string | null>(null);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    (async () => {
      const { status: cameraStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      const { status: audioStatus } = await Audio.requestPermissionsAsync();

      if (cameraStatus !== 'granted' || audioStatus !== 'granted') {
        Alert.alert('Permissions required', 'Please allow camera and audio permissions to use all features.');
      }
    })();
  }, []);

  // --- Image Handlers ---
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4,3], quality: 0.8 });
    if (!result.canceled) setImage(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4,3], quality: 0.8 });
    if (!result.canceled) setImage(result.assets[0].uri);
  };

  // --- Audio Handlers ---
  const startRecording = async () => {
    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RECORDING_OPTIONS_PRESET_HIGH_QUALITY);
      setRecording(recording);
    } catch (err) { console.error(err); Alert.alert("Error", "Failed to start recording"); }
  };

  const stopRecording = async () => {
    if (!recording) return;
    await recording.stopAndUnloadAsync();
    setAudioUri(recording.getURI());
    setRecording(null);
  };

  const playAudio = async () => {
    if (!audioUri) return;
    if (sound) { await sound.stopAsync(); await sound.unloadAsync(); }
    const { sound: newSound } = await Audio.Sound.createAsync({ uri: audioUri }, { shouldPlay: true });
    setSound(newSound); setIsPlaying(true);
    newSound.setOnPlaybackStatusUpdate((status) => { if (status.isLoaded && status.didJustFinish) setIsPlaying(false); });
    await newSound.playAsync();
  };

  const stopAudio = async () => { if (sound) { await sound.stopAsync(); await sound.unloadAsync(); setSound(null); setIsPlaying(false); } };

  const removeImage = () => setImage(null);
  const removeAudio = () => { stopAudio(); setAudioUri(null); };

  const submitQuery = () => {
    if (!textQuery && !image && !audioUri) { Alert.alert("Error", "Please add a text, image, or audio before submitting."); return; }
    Alert.alert("Success", "Query submitted successfully!");
    setTextQuery(""); setImage(null); setAudioUri(null); stopAudio();
  };

  return (
    <LinearGradient colors={['#0f0f0f', '#1a1a1a', '#0f0f0f']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        
        {/* --- Header with Back Button --- */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={28} color="#fff" />
          </TouchableOpacity>
          <LinearGradient colors={['#4CAF50', '#2E7D32']} style={styles.logoContainer}>
            <Ionicons name="leaf" size={42} color="#fff" />
          </LinearGradient>
          <Text style={styles.title}>Crop Experts</Text>
          <Text style={styles.subtitle}>Agricultural problem solver</Text>
        </View>

        {/* --- Text Input --- */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-text" size={20} color="#4CAF50" />
            <Text style={styles.sectionTitle}>Describe Your Issue</Text>
          </View>
          <TextInput
            style={styles.textInput}
            placeholder="Type your question here..."
            placeholderTextColor="#888"
            multiline numberOfLines={4}
            value={textQuery} onChangeText={setTextQuery}
          />
        </View>

        {/* --- Image Upload --- */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="images" size={20} color="#4CAF50" />
            <Text style={styles.sectionTitle}>Upload Image</Text>
          </View>
          <View style={styles.imageButtonContainer}>
            <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
              <LinearGradient colors={['#4CAF50', '#2E7D32']} style={styles.buttonGradient}>
                <Ionicons name="image" size={20} color="#fff" /><Text style={styles.imageButtonText}>Gallery</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity style={styles.imageButton} onPress={takePhoto}>
              <LinearGradient colors={['#4CAF50', '#2E7D32']} style={styles.buttonGradient}>
                <Ionicons name="camera" size={20} color="#fff" /><Text style={styles.imageButtonText}>Camera</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
          {image && (
            <View style={styles.previewContainer}>
              <Text style={styles.previewTitle}>Image Preview</Text>
              <Image source={{ uri: image }} style={styles.imagePreview} />
              <TouchableOpacity style={styles.removeButton} onPress={removeImage}>
                <Ionicons name="close-circle" size={20} color="#ff3b30" /><Text style={styles.removeButtonText}>Remove Image</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* --- Audio Recording --- */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="mic" size={20} color="#4CAF50" />
            <Text style={styles.sectionTitle}>Voice Note</Text>
          </View>
          <TouchableOpacity
            style={[styles.audioButton, recording && styles.recordingButton]}
            onPress={recording ? stopRecording : startRecording}
          >
            <LinearGradient
              colors={recording ? ['#ff5252', '#b33939'] : ['#4CAF50', '#2E7D32']}
              style={styles.audioButtonGradient}
            >
              <MaterialIcons name={recording ? "stop" : "keyboard-voice"} size={24} color="#fff" />
              <Text style={styles.audioButtonText}>{recording ? "Stop Recording" : audioUri ? "Re-record Audio" : "Record Voice Note"}</Text>
            </LinearGradient>
          </TouchableOpacity>
          {audioUri && (
            <View style={styles.previewContainer}>
              <Text style={styles.previewTitle}>Audio Preview</Text>
              <View style={styles.audioControls}>
                <TouchableOpacity style={[styles.playButton, isPlaying && styles.playingButton]} onPress={isPlaying ? stopAudio : playAudio}>
                  <LinearGradient colors={isPlaying ? ['#FF9800', '#EF6C00'] : ['#4CAF50', '#2E7D32']} style={styles.playButtonGradient}>
                    <FontAwesome name={isPlaying ? "pause" : "play"} size={14} color="#fff" />
                    <Text style={styles.playButtonText}>{isPlaying ? "Pause" : "Play"}</Text>
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity style={styles.removeButton} onPress={removeAudio}>
                  <LinearGradient colors={['#ff5252', '#b33939']} style={styles.removeButtonGradient}>
                    <Ionicons name="close-circle" size={16} color="#fff" />
                    <Text style={styles.removeButtonText}>Remove</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
              <Text style={styles.audioText}>Audio recorded: {audioUri.split("/").pop()}</Text>
            </View>
          )}
        </View>

        {/* --- Submit Button --- */}
        <TouchableOpacity style={styles.submitButton} onPress={submitQuery}>
          <LinearGradient colors={['#4CAF50', '#2E7D32']} style={styles.submitButtonGradient}>
            <Text style={styles.submitButtonText}>Submit Query</Text>
            <Ionicons name="send" size={20} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>

      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContainer: { padding: 20, paddingTop: 60 },
  header: { alignItems: "center", marginBottom: 30, marginTop: 20 },
  backButton: { position: 'absolute', left: 5, top: 1, zIndex: 10, padding: 1 },
  logoContainer: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 15, shadowColor: "#4CAF50", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 10, elevation: 10 },
  title: { fontSize: 32, fontWeight: "bold", color: "#fff", marginTop: 10, textShadowColor: 'rgba(76, 175, 80, 0.5)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },
  subtitle: { fontSize: 16, color: "#aaa", marginTop: 5 },
  section: { marginBottom: 25, backgroundColor: "#1e1e1e", padding: 20, borderRadius: 16, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5, borderWidth: 1, borderColor: "#333" },
  sectionHeader: { flexDirection: "row", alignItems: "center", marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontWeight: "600", marginLeft: 10, color: "#fff" },
  textInput: { borderWidth: 1, borderColor: "#333", borderRadius: 12, padding: 15, minHeight: 120, textAlignVertical: "top", fontSize: 16, backgroundColor: "#252525", color: "#fff" },
  imageButtonContainer: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  imageButton: { flex: 1, marginHorizontal: 5, borderRadius: 12, overflow: 'hidden' },
  buttonGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", padding: 15, borderRadius: 12 },
  imageButtonText: { marginLeft: 8, color: "#fff", fontWeight: "500" },
  audioButton: { borderRadius: 12, overflow: 'hidden' },
  audioButtonGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", padding: 15, borderRadius: 12 },
  audioButtonText: { color: "#fff", fontWeight: "bold", marginLeft: 8 },
  recordingButton: { opacity: 0.9 },
  previewContainer: { marginTop: 15, padding: 15, backgroundColor: "#252525", borderRadius: 12, borderWidth: 1, borderColor: "#333" },
  previewTitle: { fontWeight: "600", marginBottom: 10, color: "#4CAF50", fontSize: 16 },
  imagePreview: { width: "100%", height: 200, borderRadius: 12, marginBottom: 15, resizeMode: "contain", borderWidth: 1, borderColor: "#333" },
  audioControls: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  playButton: { borderRadius: 20, overflow: 'hidden', flex: 1, marginRight: 10 },
  playButtonGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, paddingHorizontal: 15, borderRadius: 20 },
  playingButton: { opacity: 0.9 },
  playButtonText: { color: "#fff", marginLeft: 5, fontWeight: "500" },
  removeButton: { borderRadius: 20, overflow: 'hidden', flex: 1, marginLeft: 10 },
  removeButtonGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, paddingHorizontal: 15, borderRadius: 20 },
  removeButtonText: { color: "#fff", marginLeft: 5, fontWeight: "500" },
  audioText: { fontSize: 12, color: "#888", fontStyle: "italic", textAlign: 'center', marginTop: 5 },
  submitButton: { borderRadius: 12, overflow: 'hidden', marginBottom: 40, shadowColor: "#4CAF50", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 10, elevation: 10 },
  submitButtonGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", padding: 18, borderRadius: 12 },
  submitButtonText: { color: "#fff", fontWeight: "bold", fontSize: 18, marginRight: 8 },
});

export default CropExperts;
