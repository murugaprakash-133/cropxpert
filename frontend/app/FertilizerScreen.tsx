import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { StorageService } from "@/services/storage";
import { User } from "@/types";
import { ArrowLeft } from "lucide-react-native";
import { useRouter } from "expo-router";

// Hardcoded fertilizer guide
const fertilizerGuide: Record<string, { range: string; tasks: string[] }[]> = {
  Wheat: [
    { range: "0-15 days", tasks: ["Starter fertilizer NPK 10-10-10", "Keep soil moist"] },
    { range: "16-30 days", tasks: ["Apply urea lightly", "Monitor for pests"] },
    { range: "31-45 days", tasks: ["Top-dress nitrogen", "Weed control"] },
    { range: "46-60 days", tasks: ["Apply phosphorus & potassium", "Mulching if soil is dry"] },
    { range: "61-75 days", tasks: ["Micronutrient foliar spray", "Reduce irrigation"] },
    { range: "76-90 days", tasks: ["Potassium fertilizer", "Protect from fungal diseases"] },
    { range: "91-105 days", tasks: ["Avoid nitrogen", "Regular irrigation", "Protect grains"] },
    { range: "106-120 days", tasks: ["Stop irrigation 7–10 days before harvest", "Harvest when grains are golden"] },
  ],
  Rice: [
    { range: "0-20 days", tasks: ["Seedling in nursery", "Maintain water level"] },
    { range: "21-40 days", tasks: ["Apply nitrogen fertilizer", "Weed control"] },
    { range: "41-60 days", tasks: ["Top-dress nitrogen", "Monitor for pests"] },
    { range: "61-90 days", tasks: ["Apply potassium", "Ensure water management"] },
    { range: "91-120 days", tasks: ["Drain water before harvest", "Harvest when mature"] },
  ],
};

export default function FertilizerScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const loadUser = async () => {
      const storedUser = await StorageService.getUser();
      setUser(storedUser || null);
    };
    loadUser();
  }, []);

  const toggleTask = (taskKey: string) => {
    setCompletedTasks((prev) => ({ ...prev, [taskKey]: !prev[taskKey] }));
  };

  if (!user) {
    return (
      <View style={styles.centered}>
        <Text style={styles.loadingText}>Loading user data...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#121212" }}>
      {/* Back Button */}
      <View style={styles.backContainer}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={28} color="#4CAF50" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingTop: 60 }}>
        <Text style={styles.title}>Fertilizer Guide</Text>
        {user.farmDetails?.crops?.map((cropName) => {
          const guide = fertilizerGuide[cropName];
          if (!guide) return null;

          return (
            <View key={cropName} style={styles.cropSection}>
              <Text style={styles.cropName}>{cropName}</Text>
              {guide.map((stage, idx) => (
                <View key={idx} style={styles.stage}>
                  <Text style={styles.stageRange}>{stage.range}</Text>
                  {stage.tasks.map((task, tIdx) => {
                    const taskKey = `${cropName}-${stage.range}-${tIdx}`;
                    const completed = completedTasks[taskKey] || false;
                    return (
                      <TouchableOpacity
                        key={tIdx}
                        style={styles.taskRow}
                        onPress={() => toggleTask(taskKey)}
                      >
                        <View style={[styles.checkbox, completed && styles.checkboxCompleted]}>
                          {completed && <Text style={styles.checkMark}>✓</Text>}
                        </View>
                        <Text style={[styles.task, completed && styles.taskCompleted]}>{task}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  backContainer: {
    position: "absolute",
    top: Platform.OS === "ios" ? 50 : 20,
    left: 20,
    zIndex: 10,
  },
  backButton: { padding: 8 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { color: "#fff", fontSize: 20 },
  title: { fontSize: 32, fontWeight: "bold", color: "#4CAF50", marginBottom: 24, textAlign: "center" },
  cropSection: { marginBottom: 32, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: "#333" },
  cropName: { fontSize: 26, fontWeight: "700", color: "#FFF", marginBottom: 12 },
  stage: { marginBottom: 16, paddingLeft: 8 },
  stageRange: { fontWeight: "700", color: "#4CAF50", fontSize: 20, marginBottom: 8 },
  taskRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#4CAF50",
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxCompleted: { backgroundColor: "#4CAF50" },
  checkMark: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  task: { color: "#CCC", fontSize: 18 },
  taskCompleted: { textDecorationLine: "line-through", color: "#888" },
});
