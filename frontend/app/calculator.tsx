import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from "react-native";
import { Info, ArrowLeft } from "lucide-react-native";
import { router } from "expo-router";
import { Colors } from "@/constants/Colors";

export default function CalculatorScreen() {
  const [gardenSize, setGardenSize] = useState("");
  const [plantType, setPlantType] = useState("");
  const [fertilizerType, setFertilizerType] = useState("");
  const [result, setResult] = useState<{
    amount: number;
    unit: string;
    instructions: string;
  } | null>(null);

  const plantTypes = [
    { label: "Vegetables", value: "vegetables", multiplier: 1.2 },
    { label: "Flowers", value: "flowers", multiplier: 1.0 },
    { label: "Herbs", value: "herbs", multiplier: 0.8 },
    { label: "Fruits", value: "fruits", multiplier: 1.5 },
    { label: "Lawn", value: "lawn", multiplier: 0.6 },
  ];

  const fertilizerTypes = [
    { label: "Granular (10-10-10)", value: "granular", rate: 2 },
    { label: "Liquid (20-20-20)", value: "liquid", rate: 1 },
    { label: "Organic Compost", value: "organic", rate: 4 },
    { label: "Slow Release", value: "slow", rate: 1.5 },
  ];

  const calculateFertilizer = () => {
    if (!gardenSize || !plantType || !fertilizerType) return;

    const size = parseFloat(gardenSize);
    if (isNaN(size) || size <= 0) return;

    const plant = plantTypes.find((p) => p.value === plantType);
    const fertilizer = fertilizerTypes.find((f) => f.value === fertilizerType);

    if (!plant || !fertilizer) return;

    const baseAmount = size * fertilizer.rate * plant.multiplier;
    const amount = Math.round(baseAmount * 100) / 100;

    let unit = "";
    let instructions = "";

    switch (fertilizerType) {
      case "granular":
        unit = "lbs";
        instructions =
          "Spread evenly over soil surface and water thoroughly. Apply every 6-8 weeks during growing season.";
        break;
      case "liquid":
        unit = "tbsp per gallon";
        instructions =
          "Mix with water and apply to soil around plants. Use every 2-3 weeks during growing season.";
        break;
      case "organic":
        unit = "cubic feet";
        instructions =
          "Work into top 2-3 inches of soil. Apply at beginning of growing season and mid-season.";
        break;
      case "slow":
        unit = "lbs";
        instructions =
          "Apply once at beginning of growing season. Work into soil around plants and water well.";
        break;
    }

    setResult({ amount, unit, instructions });
  };

  const resetCalculator = () => {
    setGardenSize("");
    setPlantType("");
    setFertilizerType("");
    setResult(null);
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <ArrowLeft color="#FFFFFF" size={24} />
          </TouchableOpacity>

          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Fertilizer Calculator</Text>
            <Text style={styles.headerSubtitle}>
              Calculate the right amount for your garden
            </Text>
          </View>
        </View>

        <View style={styles.form}>
          {/* Garden Size */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Garden Size (sq ft)</Text>
            <TextInput
              style={styles.textInput}
              value={gardenSize}
              onChangeText={setGardenSize}
              placeholder="Enter size in square feet"
              keyboardType="numeric"
              placeholderTextColor="#94a3b8"
            />
          </View>

          {/* Plant Type */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Plant Type</Text>
            <View style={styles.optionsGrid}>
              {plantTypes.map((plant) => (
                <TouchableOpacity
                  key={plant.value}
                  style={[
                    styles.optionButton,
                    plantType === plant.value && styles.optionButtonActive,
                  ]}
                  onPress={() => setPlantType(plant.value)}
                >
                  <Text
                    style={[
                      styles.optionText,
                      plantType === plant.value && styles.optionTextActive,
                    ]}
                  >
                    {plant.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Fertilizer Type */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Fertilizer Type</Text>
            <View style={styles.optionsColumn}>
              {fertilizerTypes.map((fertilizer) => (
                <TouchableOpacity
                  key={fertilizer.value}
                  style={[
                    styles.optionButtonWide,
                    fertilizerType === fertilizer.value && styles.optionButtonActive,
                  ]}
                  onPress={() => setFertilizerType(fertilizer.value)}
                >
                  <Text
                    style={[
                      styles.optionText,
                      fertilizerType === fertilizer.value && styles.optionTextActive,
                    ]}
                  >
                    {fertilizer.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Calculate Button */}
          <TouchableOpacity
            style={styles.calculateButton}
            onPress={calculateFertilizer}
            activeOpacity={0.8}
          >
            <Text style={styles.calculateButtonText}>Calculate Amount</Text>
          </TouchableOpacity>

          {/* Result */}
          {result && (
            <View style={styles.resultContainer}>
              <View style={styles.resultHeader}>
                <Text style={styles.resultTitle}>Recommended Amount</Text>
                <TouchableOpacity onPress={resetCalculator}>
                  <Text style={styles.resetText}>Reset</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.resultAmount}>
                <Text style={styles.amountNumber}>{result.amount}</Text>
                <Text style={styles.amountUnit}>{result.unit}</Text>
              </View>

              <View style={styles.instructionsContainer}>
                <View style={styles.instructionsHeader}>
                  <Info color="#3b82f6" size={16} />
                  <Text style={styles.instructionsTitle}>Application Instructions</Text>
                </View>
                <Text style={styles.instructionsText}>{result.instructions}</Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  header: { padding: 24, paddingTop: 56, position: "relative" },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    position: "absolute",
    left: 6,
    top: 59,
    zIndex: 10,
  },
  headerContent: { alignItems: "center" },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: Colors.primary,
    marginTop: 8,
    marginBottom: 4,
    textAlign: "center",
  },
  headerSubtitle: { fontSize: 16, color: "#A3A3A3", textAlign: "center" },
  form: { padding: 20 },
  inputGroup: { marginBottom: 24 },
  label: { fontSize: 16, fontWeight: "600", color: "#FFFFFF", marginBottom: 12 },
  textInput: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#333333",
  },
  optionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  optionsColumn: { gap: 8 },
  optionButton: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#333333",
    minWidth: "48%",
  },
  optionButtonWide: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#333333",
  },
  optionButtonActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  optionText: { fontSize: 14, fontWeight: "500", color: "#A3A3A3", textAlign: "center" },
  optionTextActive: { color: "#FFFFFF" },
  calculateButton: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  calculateButtonText: { fontSize: 18, fontWeight: "600", color: "#FFFFFF" },
  resultContainer: {
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    padding: 20,
    marginTop: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  resultHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  resultTitle: { fontSize: 18, fontWeight: "600", color: "#FFFFFF" },
  resetText: { fontSize: 14, color: Colors.primary, fontWeight: "500" },
  resultAmount: { alignItems: "center", marginBottom: 20 },
  amountNumber: { fontSize: 36, fontWeight: "bold", color: Colors.primary },
  amountUnit: { fontSize: 16, color: "#A3A3A3", marginTop: 4 },
  instructionsContainer: { backgroundColor: "#1E1E1E", borderRadius: 12, padding: 16 },
  instructionsHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  instructionsTitle: { fontSize: 14, fontWeight: "600", color: "#FFFFFF", marginLeft: 8 },
  instructionsText: { fontSize: 14, color: "#A3A3A3", lineHeight: 20 },
});
