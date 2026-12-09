// services/location.ts
import * as Location from "expo-location";

export async function getUserLocation() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    throw new Error("Location permission not granted");
  }

  const position = await Location.getCurrentPositionAsync({});
  const reverse = await Location.reverseGeocodeAsync(position.coords);
  const place = reverse && reverse[0] ? reverse[0] : null;

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    district: place?.district || place?.subregion || place?.city || "",
    state: place?.region || "",
    address: place
      ? [place.name, place.city, place.region, place.country].filter(Boolean).join(", ")
      : "Unknown",
  };
}
