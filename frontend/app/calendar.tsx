import React from 'react';
import { StyleSheet, View } from 'react-native';
import { RecordingProvider } from '@/constants/RecordingContext';
import CalendarScreen from '@/components/CalendarScreen';

export default function CalendarTab() {
  return (
    <RecordingProvider>
      <View style={styles.container}>
        <CalendarScreen />
      </View>
    </RecordingProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});