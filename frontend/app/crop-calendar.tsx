import React from 'react';
import { StyleSheet, View } from 'react-native';
import { RecordingProvider } from '@/constants/RecordingContext';
import RecordingScreen from '@/components/RecordingScreen';

export default function RecordTab() {
  return (
    <RecordingProvider>
      <View style={styles.container}>
        <RecordingScreen />
      </View>
    </RecordingProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});