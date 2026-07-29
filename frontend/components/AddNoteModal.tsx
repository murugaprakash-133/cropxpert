import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Mic, FileText, Square } from 'lucide-react-native';
import { useRecording } from '@/constants/RecordingContext';
import { formatDuration } from '@/utils/timeUtils';

interface AddNoteModalProps {
  visible: boolean;
  selectedDate: Date | null;
  onClose: () => void;
}

export default function AddNoteModal({ visible, selectedDate, onClose }: AddNoteModalProps) {
  const {
    isRecording,
    recordingDuration,
    startRecording,
    stopRecording,
    addNoteForDate,
  } = useRecording();

  const [noteType, setNoteType] = useState<'audio' | 'text' | null>(null);
  const [textNote, setTextNote] = useState('');
  const [noteTitle, setNoteTitle] = useState('');

  const resetModal = useCallback(() => {
    setNoteType(null);
    setTextNote('');
    setNoteTitle('');
  }, []);

  const handleClose = useCallback(() => {
    if (isRecording) {
      Alert.alert('Recording in Progress', 'Please stop the recording before closing.', [{ text: 'OK' }]);
      return;
    }
    resetModal();
    onClose();
  }, [isRecording, resetModal, onClose]);

  const handleSaveTextNote = useCallback(async () => {
    if (!selectedDate || !textNote.trim()) {
      Alert.alert('Error', 'Please enter a note.');
      return;
    }

    const title = noteTitle.trim() || 'Text Note';
    await addNoteForDate(selectedDate, {
      type: 'text',
      title,
      content: textNote.trim(),
    });

    resetModal();
    onClose();
  }, [selectedDate, textNote, noteTitle, addNoteForDate, resetModal, onClose]);

  const handleStartRecording = useCallback(async () => {
    await startRecording();
  }, [startRecording]);

  const handleStopRecording = useCallback(async () => {
    if (!selectedDate) return;
    const title = noteTitle.trim() || 'Voice Note';
    await stopRecording(selectedDate, title);
    resetModal();
    onClose();
  }, [selectedDate, noteTitle, stopRecording, resetModal, onClose]);

  if (!selectedDate) return null;

  const dateString = selectedDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <LinearGradient colors={['#121212', '#1c1c1c']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <Text style={styles.title}>Add Note</Text>
            <TouchableOpacity style={styles.closeButton} onPress={handleClose} activeOpacity={0.7}>
              <X size={24} color="white" />
            </TouchableOpacity>
          </View>

          <Text style={styles.dateText}>{dateString}</Text>

          {!noteType ? (
            <View style={styles.typeSelection}>
              <Text style={styles.sectionTitle}>Choose note type:</Text>

              <TouchableOpacity style={styles.typeButton} onPress={() => setNoteType('audio')} activeOpacity={0.8}>
                <View style={styles.typeIcon}>
                  <Mic size={32} color="white" />
                </View>
                <Text style={styles.typeButtonText}>Voice Note</Text>
                <Text style={styles.typeButtonSubtext}>Record audio</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.typeButton} onPress={() => setNoteType('text')} activeOpacity={0.8}>
                <View style={styles.typeIcon}>
                  <FileText size={32} color="white" />
                </View>
                <Text style={styles.typeButtonText}>Text Note</Text>
                <Text style={styles.typeButtonSubtext}>Write a note</Text>
              </TouchableOpacity>
            </View>
          ) : noteType === 'text' ? (
            <View style={styles.textNoteContainer}>
              <Text style={styles.sectionTitle}>Text Note</Text>

              <TextInput
                style={styles.titleInput}
                placeholder="Note title (optional)"
                placeholderTextColor="rgba(255,255,255,0.6)"
                value={noteTitle}
                onChangeText={setNoteTitle}
                returnKeyType="next"
              />

              <TextInput
                style={styles.textInput}
                placeholder="Write your note here..."
                placeholderTextColor="rgba(255,255,255,0.6)"
                value={textNote}
                onChangeText={setTextNote}
                multiline
                textAlignVertical="top"
                returnKeyType="default"
              />

              <View style={styles.buttonRow}>
                <TouchableOpacity style={[styles.actionButton, styles.cancelButton]} onPress={() => setNoteType(null)} activeOpacity={0.8}>
                  <Text style={styles.cancelButtonText}>Back</Text>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.actionButton, styles.saveButton]} onPress={handleSaveTextNote} activeOpacity={0.8}>
                  <Text style={styles.saveButtonText}>Save Note</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.audioNoteContainer}>
              <Text style={styles.sectionTitle}>Voice Note</Text>

              <TextInput
                style={styles.titleInput}
                placeholder="Note title (optional)"
                placeholderTextColor="rgba(255,255,255,0.6)"
                value={noteTitle}
                onChangeText={setNoteTitle}
                returnKeyType="done"
              />

              <View style={styles.recordingArea}>
                {isRecording ? (
                  <>
                    <View style={styles.recordingIndicator}>
                      <View style={styles.pulsingDot} />
                      <Text style={styles.recordingText}>Recording...</Text>
                    </View>

                    <Text style={styles.durationText}>{formatDuration(recordingDuration)}</Text>

                    <TouchableOpacity style={styles.stopButton} onPress={handleStopRecording} activeOpacity={0.8}>
                      <Square size={24} color="white" fill="white" />
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <Text style={styles.recordingInstructions}>Tap the microphone to start recording</Text>

                    <TouchableOpacity style={styles.recordButton} onPress={handleStartRecording} activeOpacity={0.8}>
                      <Mic size={32} color="white" />
                    </TouchableOpacity>
                  </>
                )}
              </View>

              <TouchableOpacity style={[styles.actionButton, styles.cancelButton]} onPress={() => setNoteType(null)} activeOpacity={0.8}>
                <Text style={styles.cancelButtonText}>Back</Text>
              </TouchableOpacity>
            </View>
          )}
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  title: { fontSize: 24, fontWeight: 'bold', color: 'white' },
  closeButton: { padding: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)' },
  dateText: { fontSize: 18, color: 'rgba(255,255,255,0.9)', textAlign: 'center', marginBottom: 30, paddingHorizontal: 20 },
  typeSelection: { flex: 1, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 20, fontWeight: '600', color: 'white', marginBottom: 20 },
  typeButton: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, padding: 24, marginBottom: 16, alignItems: 'center' },
  typeIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  typeButtonText: { fontSize: 18, fontWeight: '600', color: 'white', marginBottom: 4 },
  typeButtonSubtext: { fontSize: 14, color: 'rgba(255,255,255,0.7)' },
  textNoteContainer: { flex: 1, paddingHorizontal: 20 },
  titleInput: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 16, fontSize: 16, color: 'white', marginBottom: 16 },
  textInput: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 16, fontSize: 16, color: 'white', minHeight: 200, marginBottom: 24 },
  audioNoteContainer: { flex: 1, paddingHorizontal: 20 },
  recordingArea: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, padding: 32, alignItems: 'center', marginBottom: 24, minHeight: 200, justifyContent: 'center' },
  recordingIndicator: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  pulsingDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#ff4757', marginRight: 8 },
  recordingText: { fontSize: 18, fontWeight: '600', color: 'white' },
  durationText: { fontSize: 24, fontWeight: 'bold', color: 'white', marginBottom: 24, fontVariant: ['tabular-nums'] },
  recordingInstructions: { fontSize: 16, color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginBottom: 24 },
  recordButton: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#ff4757', justifyContent: 'center', alignItems: 'center' },
  stopButton: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#ff4757', justifyContent: 'center', alignItems: 'center' },
  buttonRow: { flexDirection: 'row', gap: 12 },
  actionButton: { flex: 1, paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  cancelButton: { backgroundColor: 'rgba(255,255,255,0.1)' },
  saveButton: { backgroundColor: '#4ade80' },
  cancelButtonText: { fontSize: 16, fontWeight: '600', color: 'white' },
  saveButtonText: { fontSize: 16, fontWeight: '600', color: 'white' },
});
