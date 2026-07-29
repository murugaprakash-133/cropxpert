import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mic, Square, Plus, ChevronLeft, Calendar } from 'lucide-react-native';
import { useRecording } from '@/constants/RecordingContext';
import RecordingItem from './RecordingItem';
import { formatDuration } from '@/utils/timeUtils';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/Colors';

export default function RecordingScreen() {
  const router = useRouter();

  const {
    recordings,
    isRecording,
    recordingDuration,
    isLoading,
    startRecording,
    stopRecording,
  } = useRecording();

  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    if (isRecording) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isRecording, pulseAnim]);

  if (isLoading) {
    return (
      <LinearGradient
        colors={['#121212', '#1c1c1c']}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading recordings...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#121212', '#1c1c1c']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* HEADER */}
        <View style={styles.header}>
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ChevronLeft size={24} color="white" />
          </TouchableOpacity>

          <Text style={styles.title}>Voice Recorder</Text>
          <Text style={styles.subtitle}>
            {recordings.length} recording{recordings.length !== 1 ? 's' : ''}
          </Text>

          {/* Top-right button */}
          <TouchableOpacity
            style={styles.topRightButton}
            onPress={() => router.push('/calendar')}
          >
            <Calendar size={20} color="white" />
          </TouchableOpacity>
        </View>

        {/* RECORDING SECTION */}
        <View style={styles.recordingSection}>
          {isRecording && (
            <View style={styles.timerContainer}>
              <View style={styles.recordingIndicator} />
              <Text style={styles.timerText}>
                {formatDuration(recordingDuration)}
              </Text>
            </View>
          )}

          <Animated.View
            style={[styles.recordButtonContainer, { transform: [{ scale: pulseAnim }] }]}
          >
            <TouchableOpacity
              style={[styles.recordButton, isRecording && styles.recordButtonActive]}
              onPress={isRecording ? stopRecording : startRecording}
              activeOpacity={0.8}
            >
              {isRecording ? (
                <Square size={32} color="white" fill="white" />
              ) : (
                <Mic size={32} color="white" />
              )}
            </TouchableOpacity>
          </Animated.View>

          <Text style={styles.recordButtonText}>
            {isRecording ? 'Tap to stop' : 'Tap to record'}
          </Text>
        </View>

        {/* RECORDINGS LIST */}
        <View style={styles.recordingsSection}>
          <Text style={styles.recordingsTitle}>Recent Recordings</Text>
          <ScrollView
            style={styles.recordingsList}
            showsVerticalScrollIndicator={false}
          >
            {recordings.length === 0 ? (
              <View style={styles.emptyState}>
                <Mic size={48} color="rgba(255, 255, 255, 0.5)" />
                <Text style={styles.emptyStateText}>No recordings yet</Text>
                <Text style={styles.emptyStateSubtext}>
                  Tap the record button to get started
                </Text>
              </View>
            ) : (
              recordings.map((recording) => (
                <RecordingItem
                  key={recording.id}
                  recording={recording}
                />
              ))
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '500',
  },
  header: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 30,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  topRightButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  recordingSection: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  recordingIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ff4757',
    marginRight: 12,
  },
  timerText: {
    fontSize: 24,
    fontWeight: '600',
    color: 'white',
    fontVariant: ['tabular-nums'],
  },
  recordButtonContainer: {
    marginBottom: 20,
  },
  recordButton: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  recordButtonActive: {
    backgroundColor: '#ff3742',
  },
  recordButtonText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  recordingsSection: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 30,
    paddingHorizontal: 20,
  },
  recordingsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: 'white',
    marginBottom: 20,
  },
  recordingsList: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 20,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
});
