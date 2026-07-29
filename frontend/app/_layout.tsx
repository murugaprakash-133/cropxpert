import { Slot, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, ActivityIndicator } from "react-native";

export default function RootLayout() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const loggedIn = await AsyncStorage.getItem("userToken"); // e.g. store token on login
        const firstLaunch = await AsyncStorage.getItem("alreadyLaunched");

        setLoading(false); // always render Slot

        if (!firstLaunch) {
          await AsyncStorage.setItem("alreadyLaunched", "true");
          setTimeout(() => router.replace("/welcome"), 100);
        } else if (!loggedIn) {
          setTimeout(() => router.replace("/welcome"), 100); // show Welcome if not logged in
        } else {
          // logged in → go to main tabs
          setTimeout(() => router.replace("/(tabs)"), 100);
        }
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <Slot />; // always render Slot
}
