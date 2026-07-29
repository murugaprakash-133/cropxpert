// app/(tabs)/index.tsx
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from "react-native";
import { CalendarDays, Leaf, Cloud, TrendingUp, MapPin, PhoneCall } from "lucide-react-native";
import { Colors } from "@/constants/Colors";
import { useLanguage } from "@/hooks/useLanguage";
import SlidingCards from "@/components/SlidingCards";
import LandSelector from "@/components/LandSelector";
import { WeatherService } from "@/services/weather";
import { StorageService } from "@/services/storage";
import { getUserLocation } from "@/services/location";
import { triggerCallAlert } from "@/services/alerts"; // <-- import here
import { Weather, Advisory, User } from "@/types";
import { router } from "expo-router";
import { AdvisoryCard } from "@/components/AdvisoryCard";

export default function HomeScreen() {
  const { t } = useLanguage();
  const [weather, setWeather] = useState<Weather | null>(null);
  const [advisories, setAdvisories] = useState<Advisory[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedLand, setSelectedLand] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load or initialize user
      let userData = await StorageService.getUser();
      if (!userData) {
        userData = {
          id: Date.now().toString(),
          name: "Farmer",
          location: null,
          farmDetails: { size: 0, crops: [], soilType: "", landCoordinates: [] },
          language: "en",
          createdAt: new Date().toISOString(),
        };
        await StorageService.saveUser(userData);
      }

      // Get user location and weather
      try {
        const location = await getUserLocation();
        userData = { ...userData, location };
        await StorageService.saveUser(userData);

        const currentWeather = await WeatherService.getCurrentWeather(
          location.latitude,
          location.longitude
        );
        setWeather(currentWeather);

        // --- Trigger call alert if rainfall > 40mm ---
        if (currentWeather?.rainfall && currentWeather.rainfall > 40) {
          triggerCallAlert(
            "+917305958318",
            "⚠ Heavy Rain Expected! Please take precautions."
          );
        }
      } catch (err) {
        console.warn("Location/Weather fetch failed:", err);
        Alert.alert(t("warning"), t("locationOrWeatherUnavailable"));
      }

      setUser(userData);

      // Advisories
      const savedAdvisories = await StorageService.getAdvisories();
      if (!savedAdvisories || savedAdvisories.length === 0) {
        const mockAdvisories: Advisory[] = [
          {
            id: "1",
            title: "Heavy Rain Alert",
            content: "Heavy rainfall expected in the next 48 hours.",
            category: "weather",
            priority: "high",
            location: "Punjab, India",
            createdAt: new Date().toISOString(),
          },
          {
            id: "2",
            title: "Optimal Wheat Sowing Time",
            content: "Ideal time for wheat sowing in your region.",
            category: "fertilizer",
            priority: "medium",
            location: "Punjab, India",
            createdAt: new Date(Date.now() - 86400000).toISOString(),
          },
        ];
        await StorageService.saveAdvisories(mockAdvisories);
        setAdvisories(mockAdvisories);
      } else {
        setAdvisories(savedAdvisories);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      Alert.alert(t("error"), t("failedToLoadData"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case "askQuestion":
        router.push("/crop-calendar");
        break;
      case "takePhoto":
        router.push("/plant");
        break;
      case "checkWeather":
        router.push("/weather");
        break;
      case "marketPrices":
        router.push("/MarketPricesScreen");
        break;
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.loadingText}>{t("loading")}</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#121212" }}>
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* --- Welcome Header --- */}
        <View style={styles.header}>
          <Text style={styles.welcomeText}>{t("welcome")}</Text>
          <Text style={styles.userName}>{user?.name || "Farmer"}</Text>
          <View style={styles.locationInfo}>
            <MapPin size={16} color={Colors.text.secondary} />
            <Text style={styles.locationText}>
              {user?.location?.address || "Punjab, India"}
            </Text>
          </View>
        </View>

        {/* --- Sliding Cards Carousel --- */}
        <View style={{ marginTop: -19 }}>
          <SlidingCards
            weather={weather || undefined}
            marketPrices="Wheat: ₹2000/qtl, Rice: ₹1800/qtl"
            govtSchemes="PM-Kisan, Soil Health Card, Crop Insurance"
          />
        </View>



        {/* --- Weather Section --- */}
        

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("quickActions")}</Text>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleQuickAction("askQuestion")}
            >
              <CalendarDays size={24} color={Colors.primary} />
              <Text style={styles.actionText}>Crop-Calendar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleQuickAction("takePhoto")}
            >
              <Leaf size={24} color={Colors.primary} />
              <Text style={styles.actionText}>Fertilizer Guide</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleQuickAction("checkWeather")}
            >
              <Cloud size={24} color={Colors.primary} />
              <Text style={styles.actionText}>{t("checkWeather")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleQuickAction("marketPrices")}
            >
              <TrendingUp size={24} color={Colors.primary} />
              <Text style={styles.actionText}>{t("marketPrices")}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.mapection}>
          <Text style={styles.sectionTitle}>Select Your Land</Text>
          <View style={{ height: 300, borderRadius: 12, overflow: "hidden" }}>
            <LandSelector
              onSelect={(coords) => setSelectedLand(coords)}
              onInteractionStart={() => console.log("Interaction started")}
              onInteractionEnd={() => console.log("Interaction ended")}
            />
          </View>
          {selectedLand.length === 4 && (
            <Text style={{ color: "#fff", marginTop: 8 }}>
              Land selected! Drag corners to adjust or use reset buttons.
            </Text>
          )}
        </View>

        {/* Advisories */}
         <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("recentAdvisories")}</Text>
          {advisories.slice(0, 3).map((advisory) => (
            <AdvisoryCard
              key={advisory.id}
              advisory={advisory}
              onPress={() => router.push("/(tabs)/advisory")}
              theme={"dark"}
            />
          ))}
        </View>
        <TouchableOpacity
          style={{
            backgroundColor: "#1E88E5",
            padding: 12,
            borderRadius: 8,
            margin: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() =>
            triggerCallAlert("+917305958318", "Hello Mugesh! Heavy rainfall is expected in your area. Please take precautions to protect your crops.")
          }
        >
          <PhoneCall size={20} color="#fff" />
          <Text style={{ color: "#fff", fontWeight: "bold", marginLeft: 8 }}>
            Test Call Alert
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  centered: { justifyContent: "center", alignItems: "center" },
  loadingText: { fontSize: 16, color: "#FFFFFF" },

  // --- Header ---
  header: { padding: 16, paddingTop: 20 },
  welcomeText: { fontSize: 16, color: "#FFFFFF", marginBottom: 4 },
  userName: { fontSize: 24, fontWeight: "bold", color: "#FFFFFF", marginBottom: 8 },
  locationInfo: { flexDirection: "row", alignItems: "center", gap: 4 },
  locationText: { fontSize: 14, color: "#FFFFFF" },

  section: { marginTop: 24, paddingHorizontal: 16 },
  mapection: { marginTop: 40, paddingHorizontal: 16 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 12,
  },
  quickActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  actionButton: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    width: "48%",
  },
  actionText: {
    fontSize: 12,
    color: "#FFFFFF",
    marginTop: 8,
    textAlign: "center",
  },
});
