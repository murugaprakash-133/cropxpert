import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Sun, Cloud, CloudRain, Zap } from 'lucide-react-native';
import { Weather } from '@/types';
import { useLanguage } from '@/hooks/useLanguage';

interface WeatherCardProps {
  weather: Weather;
}

export function WeatherCard({ weather }: WeatherCardProps) {
  const { t } = useLanguage();

  const getWeatherIcon = (condition: string) => {
    switch (condition.toLowerCase()) {
      case 'clear':
      case 'sunny':
        return <Sun size={32} color="#FFD700" />;
      case 'clouds':
      case 'cloudy':
        return <Cloud size={32} color="#B0B0B0" />;
      case 'rain':
      case 'rainy':
        return <CloudRain size={32} color="#00BFFF" />;
      case 'thunderstorm':
        return <Zap size={32} color="#FFA500" />;
      default:
        return <Sun size={32} color="#FFD700" />;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('todayWeather')}</Text>
        {getWeatherIcon(weather.condition)}
      </View>
      
      <View style={styles.mainInfo}>
        <Text style={styles.temperature}>{Math.round(weather.temperature)}°C</Text>
        <Text style={styles.condition}>{weather.condition}</Text>
      </View>

      <View style={styles.details}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>{t('humidity')}</Text>
          <Text style={styles.detailValue}>{weather.humidity}%</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>{t('rainfall')}</Text>
          <Text style={styles.detailValue}>{weather.rainfall}mm</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>{t('windSpeed')}</Text>
          <Text style={styles.detailValue}>{weather.windSpeed}km/h</Text>
        </View>
      </View>
    </View>
  );
}

// app/components/WeatherCard.tsx

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between", // keep icon and title apart
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  mainInfo: {
    alignItems: "center", // ✅ center only temperature + condition
    marginBottom: 16,
  },
  temperature: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#FFD700",
  },
  condition: {
    fontSize: 16,
    color: "#FFFFFF",
    textTransform: "capitalize",
    marginTop: 4,
  },
  details: {
    flexDirection: "row",
    justifyContent: "space-around", // ✅ spread details across card
    width: "100%",
  },
  detailItem: {
    alignItems: "center",
  },
  detailLabel: {
    fontSize: 12,
    color: "#B0B0B0",
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
