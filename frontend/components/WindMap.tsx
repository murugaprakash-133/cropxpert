import React from 'react';
import { View, StyleSheet } from 'react-native';
import MapView, { UrlTile, PROVIDER_GOOGLE } from 'react-native-maps';

interface WindMapProps {
  lat: number;
  lon: number;
}

const WindMap: React.FC<WindMapProps> = ({ lat, lon }) => {
  const OWM_API_KEY = 'YOUR_OPENWEATHERMAP_API_KEY';
  const tileUrl = `https://tile.openweathermap.org/map/wind_new/{z}/{x}/{y}.png?appid=${OWM_API_KEY}`;

  return (
    <View style={styles.mapContainer}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: lat,
          longitude: lon,
          latitudeDelta: 10,
          longitudeDelta: 10,
        }}
        mapType="standard"
      >
        {/* Wind tiles with opacity */}
        <UrlTile
          urlTemplate={tileUrl}
          maximumZ={19}
          tileSize={256}
          zIndex={1}
          opacity={0.5} // Makes tiles semi-transparent
        />
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  mapContainer: {
    width: '100%',
    height: 300,
    marginVertical: 20,
    borderRadius: 20,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
});

export default WindMap;
