import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import LottieView from 'lottie-react-native';

export default function WelcomeScreen() {
  const router = useRouter();

  const handleGetStarted = () => {
    router.replace('/language-selection'); // go to main tabs
  };

  return (
    <View style={styles.container}>
      {/* Lottie animation */}
      <LottieView
        source={require('@/assets/images/farming.png')}
        autoPlay
        loop
        style={{ width: 200, height: 200, backgroundColor: 'transparent' }}
      />

      {/* Title */}
      <Text style={styles.title}>CropXpert</Text>
      <Text style={styles.subtitle}>Your smart farming assistant</Text>

      {/* Get Started Button */}
      <TouchableOpacity style={styles.button} onPress={handleGetStarted}>
        <Text style={styles.buttonText}>Get Started</Text>
      </TouchableOpacity>

      <View style={styles.authLinks}>
        <TouchableOpacity onPress={() => router.push('/login')}>
          <Text style={styles.linkText}>Already have an account? <Text style={styles.linkHighlight}>Login</Text></Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Image */}
      <View style={styles.bottomImageWrapper}>
        <Image
          source={require('@/assets/images/farming.png')} // put your image here
          style={styles.bottomImage}
          resizeMode="contain"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: '#121212',
    paddingBottom: 300, // space for bottom image
  },
  title: { 
    fontSize: 32, 
    fontWeight: 'bold', 
    color: '#4CAF50', 
    marginTop: -30 
  },
  subtitle: { 
    fontSize: 16, 
    color: '#FFFFFF', 
    marginTop: 8, 
    textAlign: 'center' 
  },
  button: {
    marginTop: 30,
    backgroundColor: '#4CAF50',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 12,
  },
  buttonText: { 
    color: '#FFFFFF', 
    fontSize: 18, 
    fontWeight: '600' 
  },
  bottomImageWrapper: {
    position: 'absolute',
    bottom: -60,
    alignItems: 'center',
  },
  bottomImage: {
    width: 800,
    height: 460,
  },
  authLinks: {
    marginTop: 20,
    alignItems: 'center',
    gap: 10,
  },
  linkText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  linkHighlight: {
    color: '#4CAF50',
    fontWeight: '600',
  },
});
