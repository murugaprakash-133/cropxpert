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
import { Camera, Upload, RotateCcw, CircleCheck as CheckCircle, MessageSquare } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { BASE_URL } from '../config';
import { useLanguage } from '@/hooks/useLanguage';
import { buildChatContextPayload, getOrCreateSessionId } from '@/services/agronomyContext';

interface DiagnosisResult {
  diseaseName: string;
  image: string;
  solution?: string;
  confidence?: number;
  needsClarification?: boolean;
  sessionId: string;
  scanId?: string;
}

export default function DiagnosticsScreen() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);

  const router = useRouter();
  const { language } = useLanguage();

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
      const sessionId = await getOrCreateSessionId();

      const formData = new FormData();
      formData.append('file', { uri: selectedImage, type: 'image/jpeg', name: 'crop.jpg' } as any);
      formData.append('session_id', sessionId);

      const detectResponse = await fetch(`${BASE_URL}/upload`, {
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (!detectResponse.ok) throw new Error('Failed to detect disease');
      const detectData = await detectResponse.json();
      const diseaseName = detectData.label || 'Uncertain scan';
      const resolvedSessionId = detectData.session_id || sessionId;
      const scanId = detectData.scan_id;

      const contextPayload = await buildChatContextPayload(language);
      const chatResponse = await fetch(`${BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message:
            detectData.label
              ? `Provide a practical agronomy plan for ${diseaseName}, including cultural steps, weather precautions, and safety.`
              : 'No clear disease was detected in this leaf scan. What details should I check?',
          session_id: resolvedSessionId,
          scan_id: scanId,
          ...contextPayload,
        }),
      });

      let solution = 'No solution available.';
      let needsClarification = Boolean(detectData.needs_clarification);
      if (chatResponse.ok) {
        const chatData = await chatResponse.json();
        solution = chatData.response || chatData.reply || chatData.message || 'No solution available.';
        needsClarification = Boolean(chatData.needs_clarification);
      }

      setDiagnosis({
        diseaseName,
        image: detectData.image || selectedImage,
        solution,
        confidence: detectData.max_confidence,
        needsClarification,
        sessionId: resolvedSessionId,
        scanId,
      });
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

  const continueInChat = () => {
    if (!diagnosis) return;
    router.push({
      pathname: '/(tabs)/chatbot',
      params: {
        sessionId: diagnosis.sessionId,
        scanId: diagnosis.scanId || '',
        disease: diagnosis.diseaseName,
        solution: diagnosis.solution || '',
      },
    });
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
              <Text style={styles.resultText}>Detected: {diagnosis.diseaseName}</Text>
              {typeof diagnosis.confidence === 'number' && (
                <Text style={styles.confidenceText}>
                  Confidence: {Math.round(diagnosis.confidence * 100)}%
                </Text>
              )}

              {diagnosis.solution && (
                <View style={styles.adviceCard}>
                  <Text style={styles.adviceTitle}>
                    {diagnosis.needsClarification
                      ? 'Clarification Needed:'
                      : 'AI Agronomy Advice:'}
                  </Text>
                  {diagnosis.solution.split('\n').map((line, index) =>
                    line.trim() ? (
                      <View key={index} style={styles.bulletLine}>
                        <Text style={styles.bulletPoint}>•</Text>
                        <Text style={styles.adviceText}>{line.trim()}</Text>
                      </View>
                    ) : null
                  )}
                </View>
              )}

              <TouchableOpacity style={styles.chatButton} onPress={continueInChat}>
                <MessageSquare size={18} color="#fff" />
                <Text style={styles.buttonText}>Continue in Chat</Text>
              </TouchableOpacity>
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
  resultText: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginTop: 8, textAlign: 'center' },
  confidenceText: { color: '#AAA', fontSize: 13, marginTop: 4 },
  adviceCard: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#292929',
    borderRadius: 12,
    width: '100%',
  },
  adviceTitle: {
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
  adviceText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2E7D32',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 8,
    marginTop: 14,
    width: '100%',
  },
});
