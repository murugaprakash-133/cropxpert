import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Animated,
} from 'react-native';
import LottieView from 'lottie-react-native';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.8;
const CARD_HEIGHT = 600; // increased height

const onboardingData = [
  {
    id: '1',
    title: 'AI Crop Doctor',
    description: 'Upload a photo of a diseased crop. The app instantly identifies the problem and gives remedies. You can even purchase fertilizers or sprays directly within the app, saving time and reducing dependency on local shops.',
    animation: require('../assets/images/lotties/Disease.json'), // add your Lottie animation for this card
  },
  {
    id: '2',
    title: 'Chatbot Assistance',
    description: 'Get instant AI help for your farming queries.',
    animation: require('../assets/images/lotties/Live chatbot.json'),
  },
  {
    id: '3',
    title: 'Weather Updates',
    description: 'Get precise weather forecasts.',
    animation: require('../assets/images/lotties/weather on phone.json'),
  },
  {
    id: '4',
    title: 'Fertilizer Advisory',
    description: 'Know what fertilizers to apply and when.',
    animation: require('../assets/images/lotties/Cute chatbot greeting people with computer.json'),
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<Animated.FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = (index: number) => {
    if (index < onboardingData.length - 1) {
      flatListRef.current?.scrollToOffset({ offset: (index + 1) * width, animated: true });
    } else {
      router.replace('/(tabs)'); // navigate to main app
    }
  };

  const handleBack = () => {
    router.replace('/welcome');
  };

  const renderItem = ({ item, index }: any) => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const scale = scrollX.interpolate({
      inputRange,
      outputRange: [0.9, 1, 0.9],
      extrapolate: 'clamp',
    });
    const opacity = scrollX.interpolate({
      inputRange,
      outputRange: [0.7, 1, 0.7],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View style={[styles.card, { transform: [{ scale }], opacity }]}>
        <LottieView
          source={item.animation}
          autoPlay
          loop
          style={{ width: 300, height: 300, marginBottom: 20 }} // increased size
        />
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </Animated.View>
    );
  };

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    {
      useNativeDriver: true,
      listener: (event: any) => {
        const index = Math.round(event.nativeEvent.contentOffset.x / width);
        setCurrentIndex(index);
      },
    }
  );

  return (
    <View style={styles.container}>
      <Animated.FlatList
        ref={flatListRef}
        data={onboardingData}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ alignItems: 'center' }}
      />

      {/* Pagination Dots */}
      <View style={styles.dotsContainer}>
        {onboardingData.map((_, i) => {
          const opacity = scrollX.interpolate({
            inputRange: [(i - 1) * width, i * width, (i + 1) * width],
            outputRange: [0.3, 1, 0.3],
            extrapolate: 'clamp',
          });
          return (
            <Animated.View
              key={i.toString()}
              style={[styles.dot, { opacity }]}
            />
          );
        })}
      </View>

      {/* Footer Buttons */}
      <View style={styles.footer}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => handleNext(currentIndex)} style={styles.nextButton}>
          <Text style={styles.nextText}>
            {currentIndex === onboardingData.length - 1 ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', justifyContent: 'center' },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    marginHorizontal: (width - CARD_WIDTH) / 2,
    borderRadius: 16,
    backgroundColor: '#1E1E1E',
  },
  title: { fontSize: 24, fontWeight: 'bold', color: '#4CAF50', marginBottom: 10 },
  description: { fontSize: 16, color: '#FFFFFF', textAlign: 'center' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 30,
    paddingVertical: 20,
  },
  backButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
  },
  backText: { color: '#FFFFFF', fontSize: 16 },
  nextButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
  },
  nextText: { color: '#FFFFFF', fontSize: 16 },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 15,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4CAF50',
    marginHorizontal: 5,
  },
});
