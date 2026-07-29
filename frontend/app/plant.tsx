import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  SafeAreaView,
} from "react-native";
import { Search, ChevronRight, ArrowLeft } from "lucide-react-native";
import { router } from "expo-router";

interface Plant {
  id: string;
  name: string;
  category: string;
  image: string;
  npk: string;
  frequency: string;
  season: string;
}

export default function PlantsScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  
  const categories = ["All", "Vegetables", "Fruits", "Flowers", "Herbs", "Trees", "Crops"];

  const plants: Plant[] = [
    {
      id: "1",
      name: "Tomatoes",
      category: "Vegetables",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTHnUzdV-BLuKGHUNWLPkkZuxmyI-uRg6A7nw&s",
      npk: "10-10-10",
      frequency: "Every 2 weeks",
      season: "Spring-Summer",
    },
    {
      id: "2",
      name: "Roses",
      category: "Flowers",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcThW4LI_igYP4QkCXFatNi_KJGoQtBL5HHk2g&s",
      npk: "12-12-12",
      frequency: "Monthly",
      season: "Spring-Fall",
    },
    {
      id: "3",
      name: "Basil",
      category: "Herbs",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS6z0SzzSGNoZFW2d3fzbJ7DOybPcCluDKADg&s",
      npk: "5-5-5",
      frequency: "Every 3 weeks",
      season: "Spring-Summer",
    },
    {
      id: "4",
      name: "Lettuce",
      category: "Vegetables",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR83CAWvBc-Mcf2d3CxFDftC_VLQXbQrOp0CrmkMKLgPBuqhyvDDaOQme1JTeqeGUvtkPU&usqp=CAU",
      npk: "20-10-10",
      frequency: "Weekly",
      season: "Spring-Fall",
    },
    {
      id: "5",
      name: "Strawberries",
      category: "Fruits",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQKoCyHMwz5lrmud95w6Cq-1rTHnc40GNwnkw&s",
      npk: "10-5-10",
      frequency: "Every 2 weeks",
      season: "Spring-Summer",
    },
    {
      id: "6",
      name: "Marigolds",
      category: "Flowers",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQZXXTKN7JzQvvBtEyKjtnJv3qKaL3i18sTiw&s",
      npk: "5-10-5",
      frequency: "Monthly",
      season: "Spring-Fall",
    },
    {
      id: "7",
      name: "Wheat",
      category: "Crops",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTCaIlra9kV3LQZ5aQERQB6BjngxUdxrQxbhg&s",
      npk: "120-60-40",
      frequency: "3 applications",
      season: "Rabi (Winter)",
    },
    {
      id: "8",
      name: "Rice (Paddy)",
      category: "Crops",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS4pyIAc7-jqAQKOwudn7rYvqKoLvBz26uGZA&s",
      npk: "100-50-50",
      frequency: "3-4 applications",
      season: "Kharif (Monsoon)",
    },
  ];

  const filteredPlants = plants.filter((plant) => {
    const matchesSearch = plant.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || plant.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handlePlantPress = (plant: Plant) => {
    if (!plant || !plant.id) return;
    router.push({
      pathname: "/plant-detail",
      params: { plantData: JSON.stringify(plant) },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ArrowLeft color="#FFFFFF" size={24} />
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Plant Guide</Text>
          <Text style={styles.headerSubtitle}>Find fertilizer recommendations</Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Search color="#A3A3A3" size={20} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search plants..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#6B7280"
          />
        </View>
      </View>

      {/* Categories */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesContainer}
        contentContainerStyle={styles.categoriesContent}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryChip,
              selectedCategory === category && styles.categoryChipActive,
            ]}
            onPress={() => setSelectedCategory(category)}
          >
            <Text
              style={[
                styles.categoryText,
                selectedCategory === category && styles.categoryTextActive,
              ]}
            >
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Plants List */}
      <ScrollView style={styles.plantsContainer} showsVerticalScrollIndicator={false}>
        {filteredPlants.map((plant) => (
          <TouchableOpacity
            key={plant.id}
            style={styles.plantCard}
            onPress={() => handlePlantPress(plant)}
            activeOpacity={0.7}
          >
            <Image source={{ uri: plant.image }} style={styles.plantImage} />
            <View style={styles.plantInfo}>
              <View style={styles.plantHeader}>
                <Text style={styles.plantName}>{plant.name}</Text>
                <Text style={styles.plantCategory}>{plant.category}</Text>
              </View>
              <View style={styles.plantDetails}>
                <View style={styles.plantDetail}>
                  <Text style={styles.detailLabel}>NPK:</Text>
                  <Text style={styles.detailValue}>{plant.npk}</Text>
                </View>
                <View style={styles.plantDetail}>
                  <Text style={styles.detailLabel}>Frequency:</Text>
                  <Text style={styles.detailValue}>{plant.frequency}</Text>
                </View>
              </View>
            </View>
            <ChevronRight color="#A3A3A3" size={20} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  headerTextContainer: { flex: 1 },
  headerTitle: { fontSize: 28, fontWeight: "bold", color: "#FFFFFF", marginBottom: 4 },
  headerSubtitle: { fontSize: 16, color: "#A3A3A3" },
  searchContainer: { paddingHorizontal: 16, marginBottom: 16 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchInput: { flex: 1, marginLeft: 12, fontSize: 16, color: "#FFFFFF" },
  categoriesContainer: { marginBottom: 16 },
  categoriesContent: { paddingHorizontal: 16, gap: 8 },
 categoryChip: {
  paddingHorizontal: 12, // width stays comfortable
  paddingVertical: 6,    // reduce height
  borderRadius: 10,      // smaller radius for slimmer pills
  backgroundColor: "#1E1E1E",
  borderWidth: 1,
  borderColor: "#333",
  height:40
  
},
categoryChipActive: { 
  backgroundColor: "#22c55e", 
  borderColor: "#22c55e" 
},
categoryText: { 
  fontSize: 15,          // smaller text
  fontWeight: "500", 
  color: "#A3A3A3" 
},
categoryTextActive: { 
  color: "#FFFFFF" 
},

  plantsContainer: { flex: 1, paddingHorizontal: 16,marginTop:-550 },
  plantCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  plantImage: { width: 60, height: 60, borderRadius: 12, marginRight: 16 },
  plantInfo: { flex: 1 },
  plantHeader: { marginBottom: 8 },
  plantName: { fontSize: 18, fontWeight: "600", color: "#FFFFFF", marginBottom: 2 },
  plantCategory: { fontSize: 12, color: "#22c55e", fontWeight: "500" },
  plantDetails: { gap: 4 },
  plantDetail: { flexDirection: "row", alignItems: "center" },
  detailLabel: { fontSize: 12, color: "#A3A3A3", marginRight: 8, minWidth: 60 },
  detailValue: { fontSize: 12, color: "#FFFFFF", fontWeight: "500" },
});
