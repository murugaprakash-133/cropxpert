import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Mic, Plus } from 'lucide-react-native';
import { useRecording } from '@/constants/RecordingContext';
import RecordingItem from './RecordingItem';
import AddNoteModal from './AddNoteModal';
import { Recording } from '@/types/recording';
import { useRouter } from 'expo-router'; // Added for navigation
import { Colors } from '@/constants/Colors';

const CELL_SIZE_RATIO = 1 / 7;

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface CalendarDay {
  date: number;
  isCurrentMonth: boolean;
  fullDate: Date;
  recordings: Recording[];
}

export default function CalendarScreen() {
  const router = useRouter(); // For navigation back
  const { recordings, isLoading } = useRecording();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const { width } = Dimensions.get('window');
  const CELL_SIZE = (width - 40) * CELL_SIZE_RATIO;

  const recordingsByDate = useMemo(() => {
    const grouped: { [key: string]: Recording[] } = {};
    recordings.forEach(recording => {
      if (!recording?.createdAt?.trim()) return;
      const date = new Date(recording.createdAt);
      const dateKey = date.toDateString();
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(recording);
    });
    return grouped;
  }, [recordings]);

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const days: CalendarDay[] = [];
    const currentDateObj = new Date(startDate);

    for (let i = 0; i < 42; i++) {
      const dateKey = currentDateObj.toDateString();
      const dayRecordings = recordingsByDate[dateKey] || [];
      days.push({
        date: currentDateObj.getDate(),
        isCurrentMonth: currentDateObj.getMonth() === month,
        fullDate: new Date(currentDateObj),
        recordings: dayRecordings,
      });
      currentDateObj.setDate(currentDateObj.getDate() + 1);
    }

    return days;
  }, [currentDate, recordingsByDate]);

  const selectedDateRecordings = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = selectedDate.toDateString();
    return recordingsByDate[dateKey] || [];
  }, [selectedDate, recordingsByDate]);

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    direction === 'prev' ? newDate.setMonth(newDate.getMonth() - 1) : newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
  };

  const isToday = (date: Date) => new Date().toDateString() === date.toDateString();
  const isSelected = (date: Date) => selectedDate && date.toDateString() === selectedDate.toDateString();

  const handleAddNote = () => {
    if (!selectedDate) setSelectedDate(new Date());
    setShowAddModal(true);
  };

  if (isLoading) {
    return (
      <LinearGradient colors={['#121212', '#1c1c1c']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading calendar...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#121212', '#1c1c1c']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* HEADER */}
        <View style={styles.header}>
          {/* Back Button */}
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ChevronLeft size={24} color="white" />
          </TouchableOpacity>

          <Text style={styles.title}>Recording Calendar</Text>
          <Text style={styles.subtitle}>
            {recordings.length} recording{recordings.length !== 1 ? 's' : ''} total
          </Text>
        </View>

        {/* CALENDAR */}
        <View style={styles.calendarContainer}>
          <View style={styles.monthHeader}>
            <TouchableOpacity style={styles.navButton} onPress={() => navigateMonth('prev')}>
              <ChevronLeft size={24} color="white" />
            </TouchableOpacity>

            <Text style={styles.monthTitle}>
              {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
            </Text>

            <TouchableOpacity style={styles.navButton} onPress={() => navigateMonth('next')}>
              <ChevronRight size={24} color="white" />
            </TouchableOpacity>
          </View>

          <View style={styles.daysHeader}>
            {DAYS.map(day => (
              <Text key={day} style={styles.dayHeaderText}>{day}</Text>
            ))}
          </View>

          <View style={styles.calendarGrid}>
            {calendarDays.map(day => (
              <TouchableOpacity
                key={`${day.fullDate.getTime()}-${day.date}`}
                style={[
                  { ...styles.dayCell, width: CELL_SIZE, height: CELL_SIZE },
                  !day.isCurrentMonth && styles.dayCellInactive,
                  isToday(day.fullDate) && styles.dayCellToday,
                  isSelected(day.fullDate) && styles.dayCellSelected,
                ]}
                onPress={() => setSelectedDate(day.fullDate)}
                disabled={!day.isCurrentMonth}
              >
                <Text
                  style={[
                    styles.dayText,
                    !day.isCurrentMonth && styles.dayTextInactive,
                    isToday(day.fullDate) && styles.dayTextToday,
                    isSelected(day.fullDate) && styles.dayTextSelected,
                  ]}
                >
                  {day.date}
                </Text>
                {day.recordings.length > 0 && (
                  <View style={styles.recordingIndicator}>
                    <Text style={styles.recordingCount}>{day.recordings.length}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* RECORDINGS */}
        <View style={styles.recordingsSection}>
          {selectedDate ? (
            <>
              <Text style={styles.recordingsTitle}>
                {selectedDate.toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>
              <ScrollView style={styles.recordingsList} showsVerticalScrollIndicator={false}>
                {selectedDateRecordings.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Mic size={32} color="rgba(255,255,255,0.5)" />
                    <Text style={styles.emptyStateText}>No recordings on this date</Text>
                  </View>
                ) : (
                  selectedDateRecordings.map(recording => (
                    <RecordingItem key={recording.id} recording={recording} />
                  ))
                )}
              </ScrollView>
            </>
          ) : (
            <View style={styles.noDateSelected}>
              <Text style={styles.noDateSelectedText}>Select a date to view recordings</Text>
            </View>
          )}
        </View>

        {/* FAB */}
        {selectedDate && (
          <TouchableOpacity style={styles.fab} onPress={handleAddNote} activeOpacity={0.8}>
            <Plus size={24} color="white" />
          </TouchableOpacity>
        )}
      </SafeAreaView>

      <AddNoteModal visible={showAddModal} selectedDate={selectedDate} onClose={() => setShowAddModal(false)} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: 'white', fontSize: 18, fontWeight: '500' },
  header: { alignItems: 'center', paddingTop: 20, paddingBottom: 20 },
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
  title: { fontSize: 28, fontWeight: 'bold', color: 'white', marginBottom: 8 },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.8)' },
  calendarContainer: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  navButton: { padding: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)' },
  monthTitle: { fontSize: 20, fontWeight: '600', color: 'white' },
  daysHeader: { flexDirection: 'row', marginBottom: 10 },
  dayHeaderText: { flex: 1, textAlign: 'center', fontSize: 14, fontWeight: '500', color: 'rgba(255,255,255,0.7)', paddingVertical: 8 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { justifyContent: 'center', alignItems: 'center', position: 'relative', borderRadius: 8 },
  dayCellInactive: { opacity: 0.3 },
  dayCellToday: { backgroundColor: 'rgba(255,255,255,0.2)' },
  dayCellSelected: { backgroundColor: Colors.primary },
  dayText: { fontSize: 16, fontWeight: '500', color: 'white' },
  dayTextInactive: { color: 'rgba(255,255,255,0.3)' },
  dayTextToday: { fontWeight: 'bold' },
  dayTextSelected: { color: 'white', fontWeight: 'bold' },
  recordingIndicator: { position: 'absolute', top: 4, right: 4, backgroundColor: '#ff4757', borderRadius: 8, minWidth: 16, height: 16, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  recordingCount: { fontSize: 10, fontWeight: 'bold', color: 'white' },
  recordingsSection: { flex: 1, backgroundColor: '#1a1a1a', borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingTop: 30, paddingHorizontal: 20 },
  recordingsTitle: { fontSize: 18, fontWeight: '600', color: 'white', marginBottom: 20 },
  recordingsList: { flex: 1 },
  emptyState: { alignItems: 'center', paddingTop: 40 },
  emptyStateText: { fontSize: 16, color: 'rgba(255,255,255,0.6)', marginTop: 12, textAlign: 'center' },
  noDateSelected: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noDateSelectedText: { fontSize: 16, color: 'rgba(255,255,255,0.6)', textAlign: 'center' },
  fab: { position: 'absolute', bottom: 30, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center', elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4.65 },
});
