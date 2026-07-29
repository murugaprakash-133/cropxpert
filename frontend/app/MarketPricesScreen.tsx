import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from "react-native";
import { MapPin, TrendingUp, ArrowLeft } from "lucide-react-native";
import { getUserLocation } from "@/services/location"; // ✅ Your location helper
import { Colors } from "@/constants/Colors";
import { useRouter } from "expo-router";

const API_URL =
  "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070";
const API_KEY =
  "579b464db66ec23bdd000001e90e0f3e4e584def467be6f29b8a9be8"; // Sample Key

export default function MarketPricesScreen() {
  const [prices, setPrices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchMarketPrices();
  }, []);

  const fetchMarketPrices = async () => {
    try {
      setLoading(true);

      const location = await getUserLocation();

      const url = `${API_URL}?api-key=${API_KEY}&format=json&limit=20`;

      const response = await fetch(url);
      const data = await response.json();

      if (data && data.records) {
        const userDistrict = location?.district?.toLowerCase() || "";
        const userState = location?.state?.toLowerCase() || "";

        const filtered = data.records.filter(
          (item: any) =>
            item.district.toLowerCase() === userDistrict ||
            item.state.toLowerCase() === userState
        );

        if (filtered.length === 0) {
          Alert.alert("No Data", "No prices found for your location.");
        }

        setPrices(filtered.length > 0 ? filtered : data.records);
      } else {
        Alert.alert("Error", "No data received from server.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to fetch market prices.");
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.header}>
        <TrendingUp size={20} color={Colors.primary} />
        <Text style={styles.commodity}>{item.commodity}</Text>
      </View>
      <Text style={styles.market}>
        {item.market}, {item.district}, {item.state}
      </Text>
      <Text style={styles.variety}>Variety: {item.variety}</Text>
      <Text style={styles.price}>
        ₹ {item.min_price} - ₹ {item.max_price} (Modal: ₹ {item.modal_price})
      </Text>
      <Text style={styles.date}>Date: {item.arrival_date}</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={{ color: "#fff", marginTop: 10 }}>Fetching prices...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Back Button */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <ArrowLeft size={24} color="#fff" />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <View style={styles.locationHeader}>
        <MapPin size={18} color={Colors.text.secondary} />
        <Text style={styles.locationText}>Market Prices Near You</Text>
      </View>

      <FlatList
        data={prices}
        keyExtractor={(_, index) => index.toString()}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: 16,
    paddingTop: 40,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 6,
  },
  backText: { color: "#fff", fontSize: 16, fontWeight: "500" },
  locationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24, // Moved market header slightly down
    gap: 6,
  },
  locationText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  card: {
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
  },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 6, gap: 6 },
  commodity: { fontSize: 18, fontWeight: "bold", color: "#fff" },
  market: { fontSize: 14, color: Colors.text.secondary, marginBottom: 4 },
  variety: { fontSize: 14, color: "#aaa", marginBottom: 4 },
  price: { fontSize: 16, color: Colors.primary, fontWeight: "600" },
  date: { fontSize: 12, color: "#777", marginTop: 4 },
});
