import { Trash2, MessageCircle, Mic, Play } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Crop } from '@/types/crop';

interface CropCardProps {
  crop: Crop;
  onDelete: (cropId: string) => void;
  onAddNote: (cropId: string) => void;
  onPlayVoice?: (uri: string) => void;
}

export const CropCard: React.FC<CropCardProps> = ({
  crop,
  onDelete,
  onAddNote,
  onPlayVoice,
}) => {
  const { notes = [] } = crop; // Default empty array to avoid undefined

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });

  const getDaysRemaining = () => {
    const now = new Date();
    const harvest = new Date(crop.harvestDate);
    const diffTime = harvest.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'Harvested';
    if (diffDays === 0) return 'Harvest today!';
    return `${diffDays} days to harvest`;
  };

  const isActive = () => {
    const now = new Date();
    const sowing = new Date(crop.sowingDate);
    const harvest = new Date(crop.harvestDate);
    return now >= sowing && now <= harvest;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={[styles.colorIndicator, { backgroundColor: crop.color }]} />
          <Text style={styles.cropName}>{crop.name}</Text>
          {isActive() && (
            <View style={styles.activeTag}>
              <Text style={styles.activeText}>Growing</Text>
            </View>
          )}
        </View>
        <TouchableOpacity onPress={() => onDelete(crop.id)} style={styles.deleteButton}>
          <Trash2 size={18} color="#FF6B6B" />
        </TouchableOpacity>
      </View>

      <View style={styles.dateRow}>
        <Text style={styles.dateLabel}>Sowing:</Text>
        <Text style={styles.dateValue}>{formatDate(crop.sowingDate)}</Text>
        <Text style={styles.dateLabel}>Harvest:</Text>
        <Text style={styles.dateValue}>{formatDate(crop.harvestDate)}</Text>
      </View>

      <Text style={styles.daysRemaining}>{getDaysRemaining()}</Text>

      {notes.length > 0 && (
        <View style={styles.notesSection}>
          <Text style={styles.notesTitle}>Recent Notes:</Text>
          {notes.slice(-2).map((note) => (
            <View key={note.id} style={styles.noteItem}>
              <View style={styles.noteHeader}>
                {note.isVoiceNote && (
                  <TouchableOpacity onPress={() => note.voiceUri && onPlayVoice?.(note.voiceUri)}>
                    <Play size={12} color="#4CAF50" />
                  </TouchableOpacity>
                )}
                <Text style={styles.noteDate}>
                  {new Date(note.date).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.noteText} numberOfLines={2}>
                {note.text}
              </Text>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity onPress={() => onAddNote(crop.id)} style={styles.addNoteButton}>
        <MessageCircle size={16} color="#4CAF50" />
        <Text style={styles.addNoteText}>Add Note</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { backgroundColor: '#1E1E1E', borderRadius: 16, padding: 16, marginBottom: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  colorIndicator: { width: 12, height: 12, borderRadius: 6, marginRight: 8 },
  cropName: { fontSize: 18, fontWeight: '600', color: '#FFFFFF', flex: 1 },
  activeTag: { backgroundColor: '#4CAF50', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, marginLeft: 8 },
  activeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '600' },
  deleteButton: { padding: 4 },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  dateLabel: { color: '#888888', fontSize: 14, marginRight: 4 },
  dateValue: { color: '#FFFFFF', fontSize: 14, fontWeight: '500', marginRight: 16 },
  daysRemaining: { color: '#4CAF50', fontSize: 14, fontWeight: '500', marginBottom: 12 },
  notesSection: { marginBottom: 12 },
  notesTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '500', marginBottom: 8 },
  noteItem: { backgroundColor: '#2A2A2A', borderRadius: 8, padding: 8, marginBottom: 4 },
  noteHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  noteDate: { color: '#888888', fontSize: 12, marginLeft: 4 },
  noteText: { color: '#CCCCCC', fontSize: 13, lineHeight: 18 },
  addNoteButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2A2A2A', borderRadius: 8, padding: 12 },
  addNoteText: { color: '#4CAF50', fontSize: 14, fontWeight: '500', marginLeft: 6 },
});
