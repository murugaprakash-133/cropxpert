import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { StorageService } from "@/services/storage";
import { User as UserType } from "@/types";
import { getUserLocation } from "@/services/location";
import { ArrowLeft } from "lucide-react-native";
import LottieView from "lottie-react-native";

export default function RegisterScreen() {
  const router = useRouter();
  const [language, setLanguage] = useState<"en" | "pa" | "ta">("en");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    farmSize: "",
    crops: "",
    soilType: "",
  });

  useEffect(() => {
    (async () => {
      const lang = await AsyncStorage.getItem("appLanguage");
      if (lang === "en" || lang === "pa" || lang === "ta") setLanguage(lang);
    })();
  }, []);

  const handleRegister = async () => {
    if (!formData.name || !formData.phone) {
      Alert.alert(
        language === "en" ? "Error" : language === "pa" ? "ਗਲਤੀ" : "பிழை",
        language === "en"
          ? "Please fill in all required fields."
          : language === "pa"
          ? "ਕਿਰਪਾ ਕਰਕੇ ਸਾਰੇ ਜ਼ਰੂਰੀ ਖੇਤਰ ਭਰੋ।"
          : "தயவுசெய்து அனைத்து தேவையான புலங்களையும் நிரப்பவும்."
      );
      return;
    }

    try {
      setLoading(true); // start loading animation
      const location = await getUserLocation();

      const newUser: UserType = {
        id: Date.now().toString(),
        name: formData.name,
        phone: formData.phone,
        location,
        farmDetails: {
          size: parseFloat(formData.farmSize) || 0,
          crops: formData.crops
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean),
          soilType: formData.soilType,
        },
        language,
        createdAt: new Date().toISOString(),
      };

      await StorageService.saveUser(newUser);

      // Keep loading for 2 seconds, then go to onboarding
      setTimeout(() => {
        setLoading(false);
        router.replace("/onboarding");
      }, 2000);
    } catch (error) {
      setLoading(false);
      Alert.alert(
        language === "en" ? "Error" : language === "pa" ? "ਗਲਤੀ" : "பிழை",
        language === "en"
          ? "Something went wrong during registration."
          : language === "pa"
          ? "ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਦੌਰਾਨ ਕੁਝ ਗਲਤ ਹੋ ਗਿਆ।"
          : "பதிவின்போது ஏதோ தவறு ஏற்பட்டது."
      );
    }
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <LottieView
          source={require("@/assets/images/lotties/Sandy Loading.json")}
          autoPlay
          loop
          style={{ width: 200, height: 200 }}
        />
        <Text style={{ color: "#fff", marginTop: 20, fontSize: 16 }}>
          {language === "en"
            ? "Registering!"
            : language === "pa"
            ? "ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਪੂਰੀ ਹੋ ਗਈ!"
            : "பதிவு நிறைவடைந்தது!"}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#121212" }}>
      {/* Back button fixed at top */}
      <View style={styles.backContainer}>
        <TouchableOpacity
          onPress={() => router.replace("/language-selection")}
          style={styles.backButton}
        >
          <ArrowLeft size={24} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>
          {language === "en"
            ? "Create Account"
            : language === "pa"
            ? "ਖਾਤਾ ਬਣਾਓ"
            : "கணக்கை உருவாக்கவும்"}
        </Text>

        <TextInput
          style={styles.input}
          placeholder={
            language === "en"
              ? "Full Name"
              : language === "pa"
              ? "ਪੂਰਾ ਨਾਮ"
              : "முழு பெயர்"
          }
          placeholderTextColor="#888"
          value={formData.name}
          onChangeText={(val) => setFormData({ ...formData, name: val })}
        />
        <TextInput
          style={styles.input}
          placeholder={
            language === "en"
              ? "Phone Number"
              : language === "pa"
              ? "ਫੋਨ ਨੰਬਰ"
              : "தொலைபேசி எண்"
          }
          placeholderTextColor="#888"
          keyboardType="phone-pad"
          value={formData.phone}
          onChangeText={(val) => setFormData({ ...formData, phone: val })}
        />
        <TextInput
          style={styles.input}
          placeholder={
            language === "en"
              ? "Farm Size (acres)"
              : language === "pa"
              ? "ਖੇਤ ਦਾ ਆਕਾਰ (ਏਕੜ)"
              : "விவசாய நில அளவு (ஏக்கர்)"
          }
          placeholderTextColor="#888"
          keyboardType="numeric"
          value={formData.farmSize}
          onChangeText={(val) => setFormData({ ...formData, farmSize: val })}
        />
        <TextInput
          style={styles.input}
          placeholder={
            language === "en"
              ? "Crops (comma separated)"
              : language === "pa"
              ? "ਫਸਲਾਂ (ਕੋਮਾ ਨਾਲ ਵੱਖ ਕੀਤੀਆਂ)"
              : "பயிர்கள் (கமாவால் பிரிக்கப்பட்டது)"
          }
          placeholderTextColor="#888"
          value={formData.crops}
          onChangeText={(val) => setFormData({ ...formData, crops: val })}
        />
        <TextInput
          style={styles.input}
          placeholder={
            language === "en"
              ? "Soil Type"
              : language === "pa"
              ? "ਮਿੱਟੀ ਦੀ ਕਿਸਮ"
              : "மண் வகை"
          }
          placeholderTextColor="#888"
          value={formData.soilType}
          onChangeText={(val) => setFormData({ ...formData, soilType: val })}
        />

        <TouchableOpacity style={styles.button} onPress={handleRegister}>
          <Text style={styles.buttonText}>
            {language === "en"
              ? "Register"
              : language === "pa"
              ? "ਰਜਿਸਟਰ ਕਰੋ"
              : "பதிவு செய்யவும்"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
    paddingTop: 50, // space below back button
    backgroundColor: "#121212",
  },
  backContainer: {
    position: "absolute",
    top: Platform.OS === "ios" ? 50 : 20,
    left: 20,
    zIndex: 10,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#4CAF50",
    marginBottom: 20,
    textAlign: "center",
  },
  input: {
    backgroundColor: "#1E1E1E",
    color: "#fff",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#333",
  },
  button: {
    backgroundColor: "#4CAF50",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "600" },
});
