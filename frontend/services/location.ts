// services/location.ts
import * as Location from "expo-location";

export async function getUserLocation() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    throw new Error("Location permission not granted");
  }

  const position = await Location.getCurrentPositionAsync({});
  const reverse = await Location.reverseGeocodeAsync(position.coords);

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    address:
      reverse && reverse[0]
        ? `${reverse[0].name || ""}, ${reverse[0].city || ""}, ${reverse[0].region || ""}, ${reverse[0].country || ""}`
        : "Unknown",
  };
}
