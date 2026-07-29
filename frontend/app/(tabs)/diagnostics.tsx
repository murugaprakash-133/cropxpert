import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Camera, Upload, RotateCcw, CircleCheck as CheckCircle } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';

interface DiagnosisResult {
  diseaseName: string;
  image: string;
  solution?: string;
}

export default function DiagnosticsScreen() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);

  const router = useRouter();

  const requestPermissions = async () => {
    const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
    const mediaPermission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!cameraPermission.granted || !mediaPermission.granted) {
      Alert.alert('Permissions Required', 'Camera and photo library permissions are required.');
      return false;
    }
    return true;
  };

  const pickImage = async (fromCamera: boolean) => {
    const hasPermissions = await requestPermissions();
    if (!hasPermissions) return;

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });

    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri.startsWith('file://')
        ? result.assets[0].uri
        : 'file://' + result.assets[0].uri;
      setSelectedImage(uri);
      setDiagnosis(null);
    }
  };

  const uploadImage = async () => {
    if (!selectedImage) {
      Alert.alert('No Image', 'Please select an image first.');
      return;
    }

    setLoading(true);

    try {
      // 1️⃣ Upload image to backend for disease detection
      const formData = new FormData();
      formData.append('file', { uri: selectedImage, type: 'image/jpeg', name: 'crop.jpg' } as any);

      const detectResponse = await fetch('https://031651e8267a.ngrok-free.app/upload', {
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (!detectResponse.ok) throw new Error('Failed to detect disease');
      const detectData = await detectResponse.json();
      const diseaseName = detectData.label || 'Unknown';

      // 2️⃣ Fetch GPT solution for the detected disease
      const gptResponse = await fetch('https://031651e8267a.ngrok-free.app/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Provide a detailed solution for ${diseaseName}, including steps and precautions.`,
        }),
      });

      let solution = 'No solution available.';
      if (gptResponse.ok) {
        const gptData = await gptResponse.json();
        solution = gptData.reply || gptData.message || 'No solution available.';
      }

      setDiagnosis({ diseaseName, image: detectData.image || selectedImage, solution });
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to analyze the image or get solution.');
    } finally {
      setLoading(false);
    }
  };

  const resetAnalysis = () => {
    setSelectedImage(null);
    setDiagnosis(null);
    setLoading(false);
  };

  const getDisplayImageUri = () => {
    const img = diagnosis?.image || selectedImage;
    if (!img) return undefined;
    if (img.startsWith('data:image')) return img;
    if (/^[A-Za-z0-9+/=]+$/.test(img)) return `data:image/jpeg;base64,${img}`;
    return img;
  };

  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        padding: 16,
        alignItems: 'center',
        justifyContent: 'flex-start',
        backgroundColor: '#121212',
      }}
    >
      {!selectedImage ? (
        <View style={styles.captureSection}>
          <View style={styles.imageContainer}>
            <Camera size={64} color="#AAA" />
            <Text style={styles.placeholderText}>No image selected</Text>
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.primaryButton} onPress={() => pickImage(true)}>
              <Camera size={24} color="#fff" />
              <Text style={styles.buttonText}>Capture Image</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => pickImage(false)}>
              <Upload size={24} color="#4CAF50" />
              <Text style={styles.secondaryButtonText}>Upload from Gallery</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.analysisSection}>
          <Image source={{ uri: getDisplayImageUri() }} style={styles.previewImage} resizeMode="contain" />
          <TouchableOpacity style={styles.resetButton} onPress={resetAnalysis}>
            <RotateCcw size={20} color="white" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryButton} onPress={uploadImage} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Analyze</Text>}
          </TouchableOpacity>

          {diagnosis && (
            <View style={styles.resultCard}>
              <CheckCircle size={24} color="#4CAF50" />
              <Text style={styles.resultText}>Disease: {diagnosis.diseaseName}</Text>

              {/* GPT Solution */}
              {diagnosis.solution && (
                <View style={styles.gptSolutionCard}>
                  <Text style={styles.gptSolutionTitle}>GPT Suggested Solution:</Text>
                  {diagnosis.solution.split('\n').map((line, index) =>
                    line.trim() ? (
                      <View key={index} style={styles.bulletLine}>
                        <Text style={styles.bulletPoint}>•</Text>
                        <Text style={styles.gptSolutionText}>{line.trim()}</Text>
                      </View>
                    ) : null
                  )}
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  captureSection: { alignItems: 'center', width: '100%' },
  imageContainer: {
    width: '100%',
    height: 300,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#333',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    backgroundColor: '#1E1E1E',
  },
  placeholderText: { color: '#AAA', marginTop: 12 },
  actionButtons: { flexDirection: 'row', gap: 12 },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    padding: 12,
    borderRadius: 12,
    gap: 8,
    marginTop: 12,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#4CAF50',
    borderWidth: 2,
    padding: 12,
    borderRadius: 12,
    gap: 8,
    marginTop: 12,
  },
  buttonText: { color: '#fff', fontWeight: '600' },
  secondaryButtonText: { color: '#4CAF50', fontWeight: '600' },
  analysisSection: { alignItems: 'center', width: '100%' },
  previewImage: { width: '100%', height: 300, borderRadius: 12, marginBottom: 16, backgroundColor: '#333' },
  resetButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 8,
    borderRadius: 20,
  },
  resultCard: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  resultText: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginTop: 8 },

  // GPT Solution Styles
  gptSolutionCard: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#292929',
    borderRadius: 12,
    width: '100%',
  },
  gptSolutionTitle: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  bulletLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  bulletPoint: {
    color: '#4CAF50',
    fontSize: 14,
    marginRight: 6,
    lineHeight: 20,
  },
  gptSolutionText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
});
