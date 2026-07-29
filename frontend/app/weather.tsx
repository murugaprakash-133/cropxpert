import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Alert,
  SafeAreaView,
  Dimensions,
  Animated,
  Easing,
  TouchableOpacity,
  Modal,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';
import { WeatherService } from '@/services/weather';
import { BlurView } from 'expo-blur';
import LottieView from 'lottie-react-native';
import { useNavigation } from '@react-navigation/native';
import { WebView } from 'react-native-webview';

const { width } = Dimensions.get('window');

// Lottie Animations
const LOTTIE_ANIMATIONS = {
  'day-cloudy': require('../assets/images/lotties/sunny.json'),
  'day-rain': require('../assets/images/lotties/rain.json'),
  'day-drizzle': require('../assets/images/lotties/rain.json'),
  'day-snow': require('../assets/images/lotties/cloudy.json'),
  'day-thunderstorm': require('../assets/images/lotties/thunderstorm.json'),
  'night-clear': require('../assets/images/lotties/night-clear.json'),
  'night-cloudy': require('../assets/images/lotties/night-cloudy.json'),
  'night-rain': require('../assets/images/lotties/rain.json'),
  'night-drizzle': require('../assets/images/lotties/rain.json'),
  'night-snow': require('../assets/images/lotties/cloudy.json'),
  'night-thunderstorm': require('../assets/images/lotties/thunderstorm.json'),
  'default-night': require('../assets/images/lotties/night-clear.json'),
};

// Wind Map Component
// Wind Map Component (with dark overlay)
const WindMap: React.FC<{ lat: number; lon: number; overlay: string }> = ({ lat, lon, overlay }) => {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        html, body { margin:0; padding:0; height:130%; overflow:hidden; }
        iframe { border-radius:20px; }
      </style>
    </head>
    <body>
      <iframe
        src="https://embed.windy.com/embed2.html?lat=${lat}&lon=${lon}&zoom=6&level=surface&overlay=${overlay}&menu=&message=true&marker=&calendar=now&pressure=true&type=map&location=coordinates&detail=true&detailLat=${lat}&detailLon=${lon}&metricWind=kt"
        frameborder="0"
        width="100%"
        height="100%"
      ></iframe>
    </body>
    </html>
  `;

  return (
    <View style={{ width: '100%', height: 300, marginVertical: 20, borderRadius: 20, overflow: 'hidden' }}>
      <WebView originWhitelist={['*']} source={{ html: htmlContent }} style={{ zIndex: 0 }} />
    </View>
  );
};



const Weather: React.FC = () => {
  const [current, setCurrent] = useState<any>(null);
  const [forecast, setForecast] = useState<any[]>([]);
  const [dailyForecast, setDailyForecast] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [selectedDay, setSelectedDay] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [locationName, setLocationName] = useState<string>('');
  const navigation = useNavigation();

  const fetchWeather = async () => {
    try {
      setRefreshing(true);

      const locationData = await WeatherService.getUserLocation();
      const weatherData = await WeatherService.getCurrentWeather(locationData.lat, locationData.lon);

      setCurrent({ ...weatherData, lat: locationData.lat, lon: locationData.lon });
      setForecast(weatherData.forecast || []);

      const rawLocation = locationData.locationName || weatherData.locationName || 'Current Location';
      setLocationName(rawLocation.split(',')[0].trim());

      processDailyForecast(weatherData.forecast || []);

      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.exp),
        useNativeDriver: true,
      }).start();
    } catch (err) {
      console.error('Error fetching weather:', err);
      Alert.alert('Error', 'Could not load weather data');
      setLocationName('Location unavailable');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const processDailyForecast = (forecastData: any[]) => {
    if (!forecastData || forecastData.length === 0) {
      setDailyForecast([]);
      return;
    }

    const groupedByDay: { [key: string]: any[] } = {};
    forecastData.forEach(item => {
      const date = moment(item.dateTime).format('YYYY-MM-DD');
      if (!groupedByDay[date]) groupedByDay[date] = [];
      groupedByDay[date].push(item);
    });

    const dailyData = Object.keys(groupedByDay).map(date => {
      const dayForecasts = groupedByDay[date];
      const temps = dayForecasts.map(f => f.temperature);
      const minTemp = Math.round(Math.min(...temps));
      const maxTemp = Math.round(Math.max(...temps));

      const conditionCounts: { [key: string]: number } = {};
      dayForecasts.forEach(f => {
        conditionCounts[f.condition] = (conditionCounts[f.condition] || 0) + 1;
      });

      const mostCommonCondition = Object.keys(conditionCounts).reduce(
        (a, b) => (conditionCounts[a] > conditionCounts[b] ? a : b),
        'Clear'
      );

      return {
        date,
        day: moment(date).format('ddd'),
        minTemp,
        maxTemp,
        condition: mostCommonCondition,
        hourlyData: dayForecasts,
      };
    });

    setDailyForecast(dailyData.slice(0, 7));
  };

  useEffect(() => {
    fetchWeather();
  }, []);

  const isDayTime = () => {
    if (!current || !current.sunrise || !current.sunset) return true;
    const now = moment();
    const sunrise = moment.unix(current.sunrise);
    const sunset = moment.unix(current.sunset);
    return now.isBetween(sunrise, sunset);
  };

  const getWeatherIcon = (condition: string, isDay: boolean = true) => {
    switch (condition.toLowerCase()) {
      case 'clear': return isDay ? 'sunny-outline' : 'moon-outline';
      case 'clouds':
      case 'mostly cloudy': return isDay ? 'partly-sunny-outline' : 'cloudy-night-outline';
      case 'rain': return 'rainy-outline';
      case 'drizzle': return 'cloud-drizzle-outline';
      case 'snow': return 'snow-outline';
      case 'thunderstorm': return 'thunderstorm-outline';
      default: return isDay ? 'partly-sunny-outline' : 'cloudy-night-outline';
    }
  };

  const getWeatherAnimation = (condition: string, isDay: boolean = true) => {
    const timePrefix = isDay ? 'day' : 'night';
    const conditionKey = condition.toLowerCase();
    let animationKey = `${timePrefix}-`;

    switch (conditionKey) {
      case 'clear': animationKey += 'clear'; break;
      case 'clouds':
      case 'mostly cloudy': animationKey += 'cloudy'; break;
      case 'rain': animationKey += 'rain'; break;
      case 'drizzle': animationKey += 'drizzle'; break;
      case 'snow': animationKey += 'snow'; break;
      case 'thunderstorm': animationKey += 'thunderstorm'; break;
      default: animationKey += 'cloudy';
    }

    return LOTTIE_ANIMATIONS[animationKey] || (isDay ? LOTTIE_ANIMATIONS['default-day'] : LOTTIE_ANIMATIONS['default-night']);
  };

  const openDayDetails = (day: any) => {
    setSelectedDay(day);
    setModalVisible(true);
  };

  const renderHourlyItem = ({ item }: { item: any }) => {
    const isDayTimeHour = moment(item.dateTime).hour() >= 6 && moment(item.dateTime).hour() < 18;
    return (
      <View style={styles.hourlyDetailItem}>
        <Text style={styles.hourlyDetailTime}>{moment(item.dateTime).format('h A')}</Text>
        <Ionicons name={getWeatherIcon(item.condition, isDayTimeHour) as any} size={30} color="#fff" />
        <Text style={styles.hourlyDetailTemp}>{Math.round(item.temperature)}°</Text>
        <Text style={styles.hourlyDetailCondition}>{item.description}</Text>
        <View style={styles.hourlyDetailsExtra}>
          <View style={styles.hourlyDetailExtraItem}>
            <Ionicons name="water-outline" size={14} color="#6B8FF9" />
            <Text style={styles.hourlyDetailExtraText}>{item.humidity}%</Text>
          </View>
          <View style={styles.hourlyDetailExtraItem}>
            <Ionicons name="speedometer-outline" size={14} color="#FF6347" />
            <Text style={styles.hourlyDetailExtraText}>{Math.round(item.windSpeed)} kph</Text>
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <LinearGradient colors={['#0C0C0C', '#1A1A1A']} style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6B8FF9" />
          <Text style={styles.loadingText}>Loading weather...</Text>
        </View>
      </LinearGradient>
    );
  }

  const dayTime = isDayTime();

  return (
    <LinearGradient colors={['#0C0C0C', '#1A1A1A']} style={styles.container}>
      <StatusBar barStyle="light-content" />

      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={24} color="#fff" />
      </TouchableOpacity>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchWeather} tintColor="#6B8FF9" colors={['#6B8FF9']} />}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.animatedContainer, { opacity: fadeAnim }]}>
          <SafeAreaView style={styles.header}>
            <View style={styles.locationContainer}>
              <Ionicons name="location" size={20} color="#6B8FF9" />
              <Text style={styles.location} numberOfLines={1} adjustsFontSizeToFit>{locationName || 'Current Location'}</Text>
            </View>
            <Text style={styles.temperature}>{Math.round(current.temperature)}°</Text>
            <Text style={styles.condition}>{current.condition || 'Mostly Cloudy'}</Text>
            {dailyForecast.length > 0 && <Text style={styles.highLow}>H: {dailyForecast[0].maxTemp}° L: {dailyForecast[0].minTemp}°</Text>}
          </SafeAreaView>

          <View style={styles.illustrationWrapper}>
            <LottieView source={getWeatherAnimation(current.condition, dayTime)} autoPlay loop style={styles.lottieAnimation} />
          </View>

          {/* Current Conditions Card */}
          <BlurView intensity={80} tint="dark" style={styles.detailsCard}>
            <Text style={styles.cardTitle}>Current Conditions</Text>
            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <View style={[styles.iconContainer, { backgroundColor: 'rgba(107, 143, 249, 0.2)' }]}>
                  <Ionicons name="water-outline" size={20} color="#6B8FF9" />
                </View>
                <Text style={styles.detailValue}>{current.humidity}%</Text>
                <Text style={styles.detailLabel}>Humidity</Text>
              </View>
              <View style={styles.detailItem}>
                <View style={[styles.iconContainer, { backgroundColor: 'rgba(255, 99, 71, 0.2)' }]}>
                  <Ionicons name="thermometer-outline" size={20} color="#FF6347" />
                </View>
                <Text style={styles.detailValue}>{Math.round(current.feelsLike)}°</Text>
                <Text style={styles.detailLabel}>Feels Like</Text>
              </View>
              <View style={styles.detailItem}>
                <View style={[styles.iconContainer, { backgroundColor: 'rgba(32, 178, 170, 0.2)' }]}>
                  <Ionicons name="leaf-outline" size={20} color="#20B2AA" />
                </View>
                <Text style={styles.detailValue}>{Math.round(current.windSpeed)} kph</Text>
                <Text style={styles.detailLabel}>Wind</Text>
              </View>
              <View style={styles.detailItem}>
                <View style={[styles.iconContainer, { backgroundColor: 'rgba(176, 196, 222, 0.2)' }]}>
                  <Ionicons name="umbrella-outline" size={20} color="#B0C4DE" />
                </View>
                <Text style={styles.detailValue}>{current.rainfall || 0} mm</Text>
                <Text style={styles.detailLabel}>Rainfall</Text>
              </View>
            </View>
          </BlurView>

          {/* Hourly Forecast */}
          {forecast.length > 0 && (
            <View style={styles.hourlySection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Today's Forecast</Text>
                <Ionicons name="time-outline" size={20} color="#6B8FF9" />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hourlyScroll}>
                {forecast.slice(0, 8).map((hour, index) => {
                  const isDayTimeHour = moment(hour.dateTime).hour() >= 6 && moment(hour.dateTime).hour() < 18;
                  return (
                    <View key={index} style={styles.hourlyItem}>
                      <Text style={styles.hour}>{moment(hour.dateTime).format('h A')}</Text>
                      <View style={styles.weatherIconContainer}>
                        <Ionicons name={getWeatherIcon(hour.condition, isDayTimeHour) as any} size={24} color="#fff" />
                      </View>
                      <Text style={styles.hourTemp}>{Math.round(hour.temperature)}°</Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Daily Forecast */}
          {dailyForecast.length > 0 && (
            <View style={styles.dailySection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>7-Day Forecast</Text>
                <Ionicons name="calendar-outline" size={20} color="#6B8FF9" />
              </View>
              {dailyForecast.map((day, index) => (
                <TouchableOpacity key={index} style={styles.dailyItem} onPress={() => openDayDetails(day)}>
                  <Text style={styles.dayText}>{index === 0 ? 'Today' : day.day}</Text>
                  <View style={styles.dailyIcon}>
                    <Ionicons name={getWeatherIcon(day.condition, true) as any} size={20} color="#fff" />
                  </View>
                  <View style={styles.tempRange}>
                    <Text style={styles.dayTempMin}>{day.minTemp}°</Text>
                    <View style={styles.tempBar}>
                      <View style={[styles.tempBarFill, { width: `${((day.maxTemp - day.minTemp) / 20) * 100}%` }]} />
                    </View>
                    <Text style={styles.dayTempMax}>{day.maxTemp}°</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Wind Map */}
          {current?.lat && current?.lon && <WindMap lat={current.lat} lon={current.lon} />}

        </Animated.View>
      </ScrollView>

      {/* Day Details Modal */}
      <Modal animationType="slide" transparent visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalContainer}>
          <BlurView intensity={100} tint="dark" style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{selectedDay && moment(selectedDay.date).format('dddd, MMM D')}</Text>
                <Text style={styles.modalSubtitle}>{selectedDay && selectedDay.condition}</Text>
              </View>
              <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalSummary}>
              <View style={styles.summaryItem}>
                <Ionicons name="thermometer-outline" size={20} color="#FF9E80" />
                <Text style={styles.summaryText}>High: {selectedDay?.maxTemp}°</Text>
              </View>
              <View style={styles.summaryItem}>
                <Ionicons name="thermometer-outline" size={20} color="#6B8FF9" />
                <Text style={styles.summaryText}>Low: {selectedDay?.minTemp}°</Text>
              </View>
            </View>

            <Text style={styles.hourlyTitle}>Hourly Forecast</Text>

            <FlatList
              data={selectedDay?.hourlyData || []}
              renderItem={renderHourlyItem}
              keyExtractor={(item, index) => index.toString()}
              numColumns={2}
              contentContainerStyle={styles.hourlyDetailList}
            />
          </BlurView>
        </View>
      </Modal>
    </LinearGradient>
  );
};

// Styles remain unchanged (reuse your existing styles)
const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  animatedContainer: { alignItems: 'center' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20, width: '100%' },
  locationContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 5, maxWidth: '90%' },
  location: { color: '#fff', fontSize: 18, fontWeight: '700', marginLeft: 5, textAlign: 'center' },
  temperature: { color: '#fff', fontSize: 76, fontWeight: '500', marginTop: 10, textAlign: 'center' },
  condition: { color: '#fff', fontSize: 18, marginTop: 8, textTransform: 'capitalize', textAlign: 'center' },
  highLow: { color: '#fff', fontSize: 16, marginTop: 4, textAlign: 'center' },
  sunTimeContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 15, justifyContent: 'space-around', width: '60%' },
  sunItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.1)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  sunText: { color: '#fff', fontSize: 12, marginLeft: 5 },
  loadingText: { color: '#fff', marginTop: 12, fontSize: 16 },
  detailsCard: { borderRadius: 20, padding: 20, marginHorizontal: 20, marginTop: 30, overflow: 'hidden', backgroundColor: 'rgba(30, 30, 30, 0.7)', width: '90%', alignSelf: 'center' },
  cardTitle: { color: '#fff', fontSize: 16, fontWeight: '600', marginBottom: 15, textAlign: 'center' },
  detailsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  detailItem: { width: '45%', alignItems: 'center', padding: 12, backgroundColor: 'rgba(255, 255, 255, 0.05)', borderRadius: 16, marginBottom: 10 },
  iconContainer: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  detailValue: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginTop: 5 },
  detailLabel: { color: '#fff', fontSize: 12, opacity: 0.7, marginTop: 2 },
  hourlySection: { marginTop: 30, paddingHorizontal: 20, width: '100%' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingHorizontal: 10 },
  sectionTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  hourlyScroll: { flexDirection: 'row' },
  hourlyItem: { alignItems: 'center', width: 70, paddingVertical: 12, backgroundColor: 'rgba(255, 255, 255, 0.08)', borderRadius: 18, marginRight: 10 },
  hour: { color: '#fff', fontSize: 12, marginBottom: 8 },
  weatherIconContainer: { marginBottom: 8 },
  hourTemp: { color: '#fff', fontSize: 16, fontWeight: '600' },
  dailySection: { marginTop: 30, paddingHorizontal: 20, marginBottom: 30, width: '100%' },
  dailyItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(255, 255, 255, 0.1)' },
  dayText: { color: '#fff', fontSize: 16, width: 70 },
  dailyIcon: { width: 30, alignItems: 'center' },
  tempRange: { flexDirection: 'row', alignItems: 'center', flex: 1, marginLeft: 15 },
  dayTempMin: { color: 'rgba(255, 255, 255, 0.7)', fontSize: 14, width: 30, textAlign: 'right' },
  tempBar: { flex: 1, height: 4, backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: 2, marginHorizontal: 10 },
  tempBarFill: { height: '100%', borderRadius: 2, backgroundColor: '#6B8FF9' },
  dayTempMax: { color: '#fff', fontSize: 14, fontWeight: '600', width: 30 },
  illustrationWrapper: { alignItems: 'center', marginVertical: 10 },
  lottieAnimation: { width: 200, height: 200 },
  backButton: { position: 'absolute', top: 50, left: 20, zIndex: 10, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255, 255, 255, 0.1)', justifyContent: 'center', alignItems: 'center' },
  modalContainer: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.7)' },
  modalContent: { height: '80%', borderTopLeftRadius: 25, borderTopRightRadius: 25, overflow: 'hidden', padding: 20, backgroundColor: 'rgba(20, 20, 20, 0.9)' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  modalTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  modalSubtitle: { color: 'rgba(255, 255, 255, 0.7)', fontSize: 16, textTransform: 'capitalize' },
  closeButton: { padding: 5, backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: 20 },
  modalSummary: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20, padding: 15, backgroundColor: 'rgba(255, 255, 255, 0.05)', borderRadius: 16 },
  summaryItem: { alignItems: 'center', flexDirection: 'row' },
  summaryText: { color: '#fff', marginLeft: 8, fontSize: 16 },
  hourlyTitle: { color: '#fff', fontSize: 18, fontWeight: '600', marginBottom: 15 },
  hourlyDetailList: { paddingBottom: 20 },
  hourlyDetailItem: { flex: 1, alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.08)', borderRadius: 16, padding: 15, margin: 8, minWidth: width / 2 - 30 },
  hourlyDetailTime: { color: '#fff', fontSize: 16, fontWeight: '600', marginBottom: 10 },
  hourlyDetailTemp: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginVertical: 5 },
  hourlyDetailCondition: { color: 'rgba(255, 255, 255, 0.7)', fontSize: 12, textAlign: 'center', marginBottom: 10, textTransform: 'capitalize' },
  hourlyDetailsExtra: { flexDirection: 'row', justifyContent: 'space-around', width: '100%' },
  hourlyDetailExtraItem: { alignItems: 'center' },
  hourlyDetailExtraText: { color: '#fff', fontSize: 12, marginTop: 4 },
});
export default Weather;
