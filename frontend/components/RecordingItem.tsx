import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Alert,
  TextInput,
  Platform,
} from 'react-native';
import { Play, Pause, Trash2, Edit3, Check, X, FileText } from 'lucide-react-native';
import { useRecording } from '@/constants/RecordingContext';
import { Recording } from '@/types/recording';
import { formatDuration, formatDate } from '@/utils/timeUtils';

interface RecordingItemProps {
  recording: Recording;
}

export default function RecordingItem({ recording }: RecordingItemProps) {
  const {
    playingId,
    playRecording,
    stopPlayback,
    deleteRecording,
    renameRecording,
  } = useRecording();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(recording.name);

  const isPlaying = playingId === recording.id;

  const handlePlayPress = () => {
    if (recording.type === 'text') {
      return; // Can't play text notes
    }
    if (isPlaying) {
      stopPlayback();
    } else {
      playRecording(recording);
    }
  };

  const handleDeletePress = () => {
    if (Platform.OS === 'web') {
      const confirmed = confirm('Are you sure you want to delete this recording?');
      if (confirmed) {
        deleteRecording(recording.id);
      }
    } else {
      Alert.alert(
        'Delete Recording',
        'Are you sure you want to delete this recording?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deleteRecording(recording.id),
          },
        ]
      );
    }
  };

  const handleEditPress = () => {
    setIsEditing(true);
    setEditName(recording.name);
  };

  const handleSaveEdit = () => {
    if (editName.trim()) {
      renameRecording(recording.id, editName.trim());
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditName(recording.name);
    setIsEditing(false);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.playButton,
          recording.type === 'text' && styles.textNoteButton
        ]}
        onPress={handlePlayPress}
        activeOpacity={recording.type === 'text' ? 1 : 0.7}
        disabled={recording.type === 'text'}
      >
        {recording.type === 'text' ? (
          <FileText size={20} color="white" />
        ) : isPlaying ? (
          <Pause size={20} color="white" fill="white" />
        ) : (
          <Play size={20} color="white" fill="white" />
        )}
      </TouchableOpacity>

      <View style={styles.content}>
        {isEditing ? (
          <View style={styles.editContainer}>
            <TextInput
              style={styles.editInput}
              value={editName}
              onChangeText={setEditName}
              autoFocus
              selectTextOnFocus
              returnKeyType="done"
              onSubmitEditing={handleSaveEdit}
            />
            <View style={styles.editActions}>
              <TouchableOpacity
                style={styles.editActionButton}
                onPress={handleSaveEdit}
              >
                <Check size={16} color="#4ade80" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.editActionButton}
                onPress={handleCancelEdit}
              >
                <X size={16} color="#f87171" />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <Text style={styles.name} numberOfLines={1}>
              {recording.name}
            </Text>
            <View style={styles.details}>
              {recording.type === 'audio' && recording.duration && (
                <>
                  <Text style={styles.duration}>
                    {formatDuration(recording.duration)}
                  </Text>
                  <Text style={styles.separator}>•</Text>
                </>
              )}
              {recording.type === 'text' && (
                <>
                  <Text style={styles.typeLabel}>Text Note</Text>
                  <Text style={styles.separator}>•</Text>
                </>
              )}
              <Text style={styles.date}>
                {formatDate(recording.createdAt)}
              </Text>
            </View>
            {recording.type === 'text' && recording.content && (
              <Text style={styles.textContent} numberOfLines={2}>
                {recording.content}
              </Text>
            )}
          </>
        )}
      </View>

      {!isEditing && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleEditPress}
            activeOpacity={0.7}
          >
            <Edit3 size={18} color="rgba(255, 255, 255, 0.7)" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleDeletePress}
            activeOpacity={0.7}
          >
            <Trash2 size={18} color="rgba(255, 255, 255, 0.7)" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#667eea',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  duration: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    fontVariant: ['tabular-nums'],
  },
  separator: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 8,
  },
  date: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginLeft: 4,
  },
  editContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  editInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 12,
  },
  editActions: {
    flexDirection: 'row',
  },
  editActionButton: {
    padding: 8,
    marginLeft: 4,
  },
});