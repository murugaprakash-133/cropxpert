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
import { getUserLocation } from "@/services/location";
import { MarketService, MarketRecord } from "@/services/market";
import { Colors } from "@/constants/Colors";
import { useRouter } from "expo-router";

export default function MarketPricesScreen() {
  const [prices, setPrices] = useState<MarketRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [locationLabel, setLocationLabel] = useState("Market Prices Near You");
  const router = useRouter();

  useEffect(() => {
    fetchMarketPrices();
  }, []);

  const fetchMarketPrices = async () => {
    try {
      setLoading(true);
      const location = await getUserLocation();
      const userDistrict = location?.district || "";
      const userState = location?.state || "";

      if (userDistrict || userState) {
        setLocationLabel(
          [userDistrict, userState].filter(Boolean).join(", ")
        );
      }

      // Query FastAPI backend with state + district filters first, then broader fallbacks.
      let records = await MarketService.getMarketPrices({
        state: userState,
        district: userDistrict,
        limit: 20,
      });

      if (records.length === 0 && userState) {
        records = await MarketService.getMarketPrices({
          state: userState,
          limit: 20,
        });
      }

      if (records.length === 0) {
        records = await MarketService.getMarketPrices({ limit: 20 });
      }

      if (records.length === 0) {
        Alert.alert("No Data", "No market prices could be loaded right now.");
      }

      setPrices(records);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to fetch market prices.");
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: MarketRecord }) => (
    <View style={styles.card}>
      <View style={styles.header}>
        <TrendingUp size={20} color={Colors.primary} />
        <Text style={styles.commodity}>{item.crop}</Text>
      </View>
      <Text style={styles.market}>
        {[item.market, item.district, item.state].filter(Boolean).join(", ")}
      </Text>
      {!!item.variety && (
        <Text style={styles.variety}>Variety: {item.variety}</Text>
      )}
      <Text style={styles.price}>
        ₹ {item.min_price || item.price} - ₹ {item.max_price || item.price} (Modal: ₹ {item.price})
      </Text>
      {!!item.arrival_date && (
        <Text style={styles.date}>Date: {item.arrival_date}</Text>
      )}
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
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <ArrowLeft size={24} color="#fff" />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <View style={styles.locationHeader}>
        <MapPin size={18} color={Colors.text.secondary} />
        <Text style={styles.locationText}>{locationLabel}</Text>
      </View>

      <FlatList
        data={prices}
        keyExtractor={(item: MarketRecord, index: number) => `${item.crop}-${item.market}-${index}`}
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
    marginBottom: 24,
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
