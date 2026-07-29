import React, { useState, useRef, useEffect } from "react";
import { View, StyleSheet, Alert, TouchableOpacity, Text } from "react-native";
import MapView, { Marker, Polygon, MapPressEvent, LatLng } from "react-native-maps";
import { getUserLocation } from "@/services/location";

type Coord = { latitude: number; longitude: number };
type Props = {
  onSelect: (coords: Coord[]) => void;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
};

const LandSelector: React.FC<Props> = ({ onSelect, onInteractionStart, onInteractionEnd }) => {
  const [corners, setCorners] = useState<Coord[]>([]);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [initialRegion, setInitialRegion] = useState<any>(null);
  const mapRef = useRef<MapView>(null);

  // Fetch current location
  useEffect(() => {
    const fetchLocation = async () => {
      try {
        const loc = await getUserLocation();
        const region = {
          latitude: loc.latitude,
          longitude: loc.longitude,
          latitudeDelta: 0.001,
          longitudeDelta: 0.001,
        };
        setInitialRegion(region);
        if (mapRef.current) mapRef.current.animateToRegion(region, 1000);
      } catch (err) {
        console.warn("Location fetch failed:", err);
        Alert.alert("Location Error", "Could not fetch your current location.");
        setInitialRegion({
          latitude: 10.9559,
          longitude: 76.9291,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      }
    };
    fetchLocation();
  }, []);

  const fitMapToCorners = (points: Coord[]) => {
    if (mapRef.current && points.length === 4) {
      mapRef.current.fitToCoordinates(points as LatLng[], {
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
        animated: true,
      });
    }
  };

  // Tap to create rectangle (2 taps)
  const handleMapPress = (event: MapPressEvent) => {
    onInteractionStart?.();
    if (corners.length >= 2) {
      onInteractionEnd?.();
      return;
    }

    const { latitude, longitude } = event.nativeEvent.coordinate;
    const newPoints = [...corners, { latitude, longitude }];
    setCorners(newPoints);

    if (newPoints.length === 2) {
      const [p1, p2] = newPoints;
      const minLat = Math.min(p1.latitude, p2.latitude);
      const maxLat = Math.max(p1.latitude, p2.latitude);
      const minLon = Math.min(p1.longitude, p2.longitude);
      const maxLon = Math.max(p1.longitude, p2.longitude);

      const rect: Coord[] = [
        { latitude: minLat, longitude: minLon },
        { latitude: minLat, longitude: maxLon },
        { latitude: maxLat, longitude: maxLon },
        { latitude: maxLat, longitude: minLon },
      ];

      setCorners(rect);
      onSelect(rect);
      fitMapToCorners(rect);
    }
    setTimeout(() => onInteractionEnd?.(), 50);
  };

  // Drag corner dots
  const handleCornerDrag = (index: number, coord: Coord) => {
    const updated = [...corners];
    updated[index] = coord;
    setCorners(updated);
    onSelect(updated);
  };

  // Reset map to current location
  const resetLocation = async () => {
    try {
      const loc = await getUserLocation();
      const region = {
        latitude: loc.latitude,
        longitude: loc.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      };
      if (mapRef.current) mapRef.current.animateToRegion(region, 1000);
    } catch (err) {
      Alert.alert("Error", "Could not fetch current location.");
    }
  };

  // Reset selected points
  const resetPoints = () => {
    setCorners([]);
    onSelect([]);
  };

  if (!initialRegion) return null;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        mapType="satellite"
        onPress={handleMapPress}
        scrollEnabled={scrollEnabled}
        onTouchStart={() => onInteractionStart?.()}
        onTouchEnd={() => onInteractionEnd?.()}
        onPanDrag={() => onInteractionStart?.()}
      >
        {corners.length === 4 && (
          <>
            <Polygon
              coordinates={corners}
              strokeColor="blue"
              fillColor="rgba(0,0,255,0.2)"
              strokeWidth={2}
            />
            {corners.map((corner, i) => (
              <Marker
                key={i}
                coordinate={corner}
                draggable
                onDragStart={() => {
                  setScrollEnabled(false);
                  onInteractionStart?.();
                }}
                onDragEnd={(e) => {
                  handleCornerDrag(i, e.nativeEvent.coordinate);
                  setScrollEnabled(true);
                  onInteractionEnd?.();
                }}
              >
                {/* Small dot */}
                <View style={styles.dot} />
              </Marker>
            ))}
          </>
        )}
      </MapView>

      {/* Reset Location Button */}
      <View style={styles.resetButtonContainer}>
        <TouchableOpacity style={styles.resetButton} onPress={resetLocation}>
          <Text style={styles.resetButtonText}>Reset Location</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.resetButton, { backgroundColor: "#E53935", marginTop: 8 }]} onPress={resetPoints}>
          <Text style={styles.resetButtonText}>Reset Points</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default LandSelector;

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "red",
    borderWidth: 2,
    borderColor: "white",
  },
  resetButtonContainer: {
    position: "absolute",
    top: 16,
    right: 16,
    zIndex: 10,
  },
  resetButton: {
    backgroundColor: "#1E88E5",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    elevation: 3,
  },
  resetButtonText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
