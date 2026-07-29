import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, router } from "expo-router";
import {
  ArrowLeft,
  Calendar,
  Droplets,
  Sun,
  Thermometer,
  Info,
  Calculator,
  Check,
} from "lucide-react-native";

export default function PlantDetailScreen() {
  const { plantData } = useLocalSearchParams();

  if (!plantData || typeof plantData !== "string") {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={{ color: "#FFFFFF" }}>Plant data not found</Text>
      </SafeAreaView>
    );
  }

  const plant = JSON.parse(plantData);

  const fertilizingTips = [
    "Water plants before applying fertilizer to prevent root burn",
    "Apply fertilizer in the morning when temperatures are cooler",
    "Follow the package instructions for dilution rates",
    "Monitor plants for signs of over-fertilization",
  ];

  const seasonalSchedule = [
    { season: "Spring", task: "Begin regular fertilizing", frequency: "Every 2 weeks" },
    { season: "Summer", task: "Continue feeding", frequency: "Every 2-3 weeks" },
    { season: "Fall", task: "Reduce frequency", frequency: "Monthly" },
    { season: "Winter", task: "Stop fertilizing", frequency: "None" },
  ];

  const [completed, setCompleted] = useState<Record<string, boolean>>({});

  const toggleTask = (season: string) => {
    setCompleted((prev) => ({
      ...prev,
      [season]: !prev[season],
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ArrowLeft color="#ffffff" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{plant.name}</Text>
        <TouchableOpacity
          style={styles.calcButton}
          onPress={() => router.push("/calculator")}
          activeOpacity={0.7}
        >
          <Calculator color="#ffffff" size={20} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Plant Image */}
        <Image source={{ uri: plant.image }} style={styles.plantImage} />

        {/* Info Grid */}
        <View style={styles.infoSection}>
          <View style={styles.infoGrid}>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>NPK Ratio</Text>
              <Text style={styles.infoValue}>{plant.npk}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Frequency</Text>
              <Text style={styles.infoValue}>{plant.frequency}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Season</Text>
              <Text style={styles.infoValue}>{plant.season}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Category</Text>
              <Text style={styles.infoValue}>{plant.category}</Text>
            </View>
          </View>
        </View>

        {/* Fertilizing Guide */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Info color="#60a5fa" size={20} />
            <Text style={styles.sectionTitle}>Fertilizing Guide</Text>
          </View>
          <View style={styles.guideCard}>
            <Text style={styles.guideTitle}>Recommended Fertilizer</Text>
            <Text style={styles.guideText}>
              Use a balanced {plant.npk} fertilizer for optimal growth.
            </Text>
          </View>
          <View style={styles.guideCard}>
            <Text style={styles.guideTitle}>Application Method</Text>
            <Text style={styles.guideText}>
              Sprinkle around base and water thoroughly. For liquid, dilute and apply to soil.
            </Text>
          </View>
        </View>

        {/* Seasonal Checklist */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Calendar color="#22c55e" size={20} />
            <Text style={styles.sectionTitle}>Seasonal Schedule</Text>
          </View>
          {seasonalSchedule.map((item) => {
            const done = completed[item.season] || false;
            return (
              <TouchableOpacity
                key={item.season}
                style={[styles.scheduleItem, done && styles.scheduleItemDone]}
                onPress={() => toggleTask(item.season)}
                activeOpacity={0.8}
              >
                <View style={styles.seasonBadge}>
                  <Text style={styles.seasonText}>{item.season}</Text>
                </View>
                <View style={styles.scheduleContent}>
                  <Text style={[styles.scheduleTask, done && styles.taskCompleted]}>
                    {item.task}
                  </Text>
                  <Text style={[styles.scheduleFrequency, done && styles.taskCompleted]}>
                    {item.frequency}
                  </Text>
                </View>
                <View style={[styles.checkbox, done && styles.checkboxCompleted]}>
                  {done && <Check color="#fff" size={16} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Care Tips */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Droplets color="#06b6d4" size={20} />
            <Text style={styles.sectionTitle}>Care Tips</Text>
          </View>
          {fertilizingTips.map((tip) => (
            <View key={tip} style={styles.tipItem}>
              <View style={styles.tipBullet} />
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>

        {/* Growing Conditions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Sun color="#fbbf24" size={20} />
            <Text style={styles.sectionTitle}>Optimal Conditions</Text>
          </View>
          <View style={styles.conditionsGrid}>
            <View style={styles.conditionCard}>
              <Sun color="#fbbf24" size={24} />
              <Text style={styles.conditionLabel}>Light</Text>
              <Text style={styles.conditionValue}>Full Sun</Text>
            </View>
            <View style={styles.conditionCard}>
              <Droplets color="#06b6d4" size={24} />
              <Text style={styles.conditionLabel}>Water</Text>
              <Text style={styles.conditionValue}>Regular</Text>
            </View>
            <View style={styles.conditionCard}>
              <Thermometer color="#ef4444" size={24} />
              <Text style={styles.conditionLabel}>Temp</Text>
              <Text style={styles.conditionValue}>65-75°F</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" }, // dark background
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#121212",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center", alignItems: "center",
  },
  headerTitle: { fontSize: 20, fontWeight: "600", color: "#22c55e", flex: 1, textAlign: "center" },
  calcButton: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center", alignItems: "center",
  },
  plantImage: { width: "100%", height: 240 },
  infoSection: { padding: 20 },
  infoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  infoCard: {
    backgroundColor: "#1E1E1E", borderRadius: 12, padding: 16,
    flex: 1, minWidth: "45%", alignItems: "center",
  },
  infoLabel: { fontSize: 12, color: "#A3A3A3", marginBottom: 4 },
  infoValue: { fontSize: 16, color: "#FFFFFF", fontWeight: "600" },
  section: { paddingHorizontal: 16, marginBottom: 24 },
  sectionHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: "#FFFFFF", marginLeft: 8 },
  guideCard: {
    backgroundColor: "#1E1E1E", borderRadius: 12, padding: 16, marginBottom: 12,
  },
  guideTitle: { fontSize: 16, fontWeight: "600", color: "#FFFFFF", marginBottom: 8 },
  guideText: { fontSize: 14, color: "#A3A3A3", lineHeight: 20 },
  scheduleItem: {
    backgroundColor: "#1E1E1E", borderRadius: 12, padding: 16,
    marginBottom: 8, flexDirection: "row", alignItems: "center",
  },
  scheduleItemDone: { backgroundColor: "#16a34a" },
  seasonBadge: {
    backgroundColor: "#22c55e", paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 16, marginRight: 16,
  },
  seasonText: { fontSize: 12, fontWeight: "600", color: "#fff" },
  scheduleContent: { flex: 1 },
  scheduleTask: { fontSize: 14, fontWeight: "500", color: "#fff", marginBottom: 2 },
  scheduleFrequency: { fontSize: 12, color: "#A3A3A3" },
  taskCompleted: { textDecorationLine: "line-through", color: "#E2E8F0" },
  checkbox: {
    width: 24, height: 24, borderRadius: 6, borderWidth: 2,
    borderColor: "#fff", justifyContent: "center", alignItems: "center",
  },
  checkboxCompleted: { backgroundColor: "#22c55e", borderColor: "#22c55e" },
  tipItem: {
    flexDirection: "row", alignItems: "flex-start",
    marginBottom: 12, backgroundColor: "#1E1E1E",
    borderRadius: 8, padding: 12,
  },
  tipBullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#22c55e", marginTop: 6, marginRight: 12 },
  tipText: { fontSize: 14, color: "#A3A3A3", lineHeight: 20, flex: 1 },
  conditionsGrid: { flexDirection: "row", gap: 12 },
  conditionCard: {
    flex: 1, backgroundColor: "#1E1E1E", borderRadius: 12, padding: 16, alignItems: "center",
  },
  conditionLabel: { fontSize: 12, color: "#A3A3A3", marginTop: 8, marginBottom: 4 },
  conditionValue: { fontSize: 14, color: "#fff", fontWeight: "600" },
});
