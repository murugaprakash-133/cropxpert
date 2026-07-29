// app/components/SlidingCards.tsx
import React, { useRef, useEffect, useState } from "react";
import { View, ScrollView, Dimensions, StyleSheet, Text } from "react-native";
import { Weather } from "@/types";
import { WeatherCard } from "./WeatherCard"; // ✅ import your WeatherCard
import { LineChart } from "react-native-chart-kit";

const { width } = Dimensions.get("window");

type SlidingCardsProps = {
  weather?: Weather;
  marketPrices?: string;
  govtSchemes?: string;
};

const SlidingCards: React.FC<SlidingCardsProps> = ({
  weather,
  marketPrices,
  govtSchemes,
}) => {
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);

  // Static market data
  const marketData = {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    datasets: [
      {
        data: [2000, 2100, 2050, 2150, 2200, 2250, 2300],
        color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`,
        strokeWidth: 2,
      },
    ],
  };

  const cards = [
    {
      key: "weather",
      content: weather ? <WeatherCard weather={weather} /> : <Text style={styles.content}>Weather info unavailable</Text>,
      backgroundColor: "#1E1E1E",
    },
    {
      key: "market",
      content: (
        <View style={styles.marketContainer}>
          <Text style={styles.marketTitle}>Wheat Prices (2300₹/qtl)</Text>
          <LineChart
            data={marketData}
            width={width - 40}
            height={180}
            chartConfig={{
              backgroundGradientFrom: "#1E1E1E",
              backgroundGradientTo: "#1E1E1E",
              color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
              propsForDots: {
                r: "4",
                strokeWidth: "2",
                stroke: "#4CAF50",
              },
            }}
            bezier
            style={{ borderRadius: 12 }}
          />
        </View>
      ),
      backgroundColor: "#1E1E1E",
    },
    {
      key: "govt",
      content: (
        <Text style={styles.content}>
          {govtSchemes || "Govt schemes info unavailable"}
        </Text>
      ),
      backgroundColor: "#1E1E1E",
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      const nextIndex = (index + 1) % cards.length;
      setIndex(nextIndex);
      scrollRef.current?.scrollTo({ x: nextIndex * width, animated: true });
    }, 4000);
    return () => clearInterval(interval);
  }, [index]);

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
      >
        {cards.map((card) => (
          <View
            key={card.key}
            style={[styles.card, { backgroundColor: card.backgroundColor, width: width }]}
          >
            {card.content}
          </View>
        ))}
      </ScrollView>

      <View style={styles.dotsContainer}>
        {cards.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                opacity: i === index ? 1 : 0.3,
                transform: [{ scale: i === index ? 1.2 : 1 }],
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

export default SlidingCards;

const styles = StyleSheet.create({
  container: { height: 240, marginVertical: 16, width: "100%" },
  card: {
    borderRadius: 16,
    padding: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  content: { color: "#fff", fontSize: 16, textAlign: "center" },

  // Market chart styles
  marketContainer: {
    width: "100%",
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#1E1E1E",
    alignItems: "center",
  },
  marketTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFD700",
    marginBottom: 12,
    textAlign: "center",
  },

  dotsContainer: { flexDirection: "row", justifyContent: "center", marginTop: 12 },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 6,
    backgroundColor: "#fff",
    marginHorizontal: 4,
  },
});
