import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";

export default function LanguageSelectionScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<"en" | "pa" | "ta" | null>(null);

  const handleConfirm = async () => {
    if (!selected) return;

    await AsyncStorage.setItem("appLanguage", selected);
    router.replace("/register"); // go to registration after choosing language
  };

  return (
    <View style={styles.container}>
      {/* Back Button */}
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace("/welcome")}>
        <ArrowLeft size={24} color="#fff" />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>🌐 Choose Your Language</Text>

      <TouchableOpacity
        style={[styles.option, selected === "en" && styles.selected]}
        onPress={() => setSelected("en")}
      >
        <Text style={styles.optionText}>English</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.option, selected === "pa" && styles.selected]}
        onPress={() => setSelected("pa")}
      >
        <Text style={styles.optionText}>ਪੰਜਾਬੀ</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.option, selected === "ta" && styles.selected]}
        onPress={() => setSelected("ta")}
      >
        <Text style={styles.optionText}>தமிழ்</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.confirmButton, !selected && { opacity: 0.5 }]}
        disabled={!selected}
        onPress={handleConfirm}
      >
        <Text style={styles.confirmText}>Continue</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#121212", padding: 20 },
  backButton: { 
    position: "absolute", 
    top: 50, 
    left: 20, 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 8 
  },
  backText: { color: "#fff", fontSize: 16 },
  title: { fontSize: 24, fontWeight: "bold", color: "#fff", marginBottom: 30 },
  option: {
    backgroundColor: "#1E1E1E",
    padding: 15,
    borderRadius: 10,
    marginVertical: 10,
    width: "80%",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#333",
  },
  selected: {
    borderColor: "#4CAF50",
    backgroundColor: "#2E2E2E",
  },
  optionText: { fontSize: 18, color: "#fff" },
  confirmButton: {
    marginTop: 30,
    backgroundColor: "#4CAF50",
    paddingVertical: 14,
    paddingHorizontal: 50,
    borderRadius: 12,
  },
  confirmText: { color: "#fff", fontSize: 18, fontWeight: "600" },
});
