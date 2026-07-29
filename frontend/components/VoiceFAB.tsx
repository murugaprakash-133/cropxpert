import * as Haptics from 'expo-haptics';
import { Mic, MicOff, Loader } from 'lucide-react-native';
import React from 'react';
import { Animated, Platform, StyleSheet, TouchableOpacity } from 'react-native';

interface VoiceFABProps {
  isRecording: boolean;
  isTranscribing: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
}

export const VoiceFAB: React.FC<VoiceFABProps> = ({
  isRecording,
  isTranscribing,
  onStartRecording,
  onStopRecording,
}) => {
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    if (isRecording) {
      // Start pulsing animation
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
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

  const handlePress = async () => {
    if (Platform.OS !== 'web') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    // Scale animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    if (isRecording) {
      onStopRecording();
    } else {
      onStartRecording();
    }
  };

  const getIcon = () => {
    if (isTranscribing) return <Loader size={24} color="#FFFFFF" />;
    if (isRecording) return <MicOff size={24} color="#FFFFFF" />;
    return <Mic size={24} color="#FFFFFF" />;
  };

  const getBackgroundColor = () => {
    if (isTranscribing) return '#FF9800';
    if (isRecording) return '#F44336';
    return '#4CAF50';
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [
            { scale: scaleAnim },
            { scale: pulseAnim },
          ],
        },
      ]}
    >
      <TouchableOpacity
        onPress={handlePress}
        style={[
          styles.fab,
          { backgroundColor: getBackgroundColor() },
        ]}
        disabled={isTranscribing}
        activeOpacity={0.8}
      >
        {getIcon()}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    zIndex: 1000,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});