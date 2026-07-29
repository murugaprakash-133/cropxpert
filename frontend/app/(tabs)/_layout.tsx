import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Tabs } from "expo-router";
import { createDrawerNavigator } from "@react-navigation/drawer";
import { DrawerActions, useNavigation } from "@react-navigation/native";
import {
  Chrome as Home,
  MessageCircle,
  Camera,
  Users,
  User,
  Menu,
  Building,
  House,
} from "lucide-react-native";
import LottieView from "lottie-react-native";
import { Colors } from "@/constants/Colors";
import { useLanguage } from "@/hooks/useLanguage";
import { VoiceButton } from "@/components/VoiceButton";
import FeedbackScreen from "../FeedbackScreen";
import ExpertsScreen from "../Experts";

const Drawer = createDrawerNavigator();

// ---------- Custom Header ----------
function AppHeader() {
  const navigation = useNavigation();

  return (
    <View style={styles.header}>
      {/* Hamburger Icon */}
      <TouchableOpacity
        style={styles.menuButton}
        onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
      >
        <Menu size={26} color="#fff" />
      </TouchableOpacity>

      {/* Lottie + Title */}
      <View style={styles.headerCenter}>
        <LottieView
          source={require("@/assets/images/lotties/logo1.json")}
          autoPlay
          loop
          style={styles.lottie}
        />
        <Text style={styles.title}>CropXpert</Text>
      </View>

      {/* Profile Icon */}
      <TouchableOpacity onPress={() => navigation.navigate("profile")}>
        <User size={26} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

// ---------- Tabs Layout ----------
function TabsLayout() {
  const { t } = useLanguage();

  // ---------- Custom Tab Bar ----------
  const CustomTabBar = ({ state, descriptors, navigation }) => {
    return (
      <View style={styles.tabBar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          // Insert mic after Chatbot (index 1)
          if (index === 1) {
            return (
              <React.Fragment key={route.key}>
                {/* Chatbot Tab */}
                <TouchableOpacity
                  onPress={() => navigation.navigate(route.name)}
                  style={{ flex: 1, alignItems: "center" }}
                >
                  {options.tabBarIcon &&
                    options.tabBarIcon({
                      size: 24,
                      color: isFocused ? Colors.primary : Colors.text.light,
                    })}
                  <Text
                    style={{
                      color: isFocused ? Colors.primary : Colors.text.light,
                      fontSize: 12,
                    }}
                  >
                    {options.title || route.name}
                  </Text>
                </TouchableOpacity>

                {/* Floating Mic */}
                <View style={styles.micContainer}>
                  <VoiceButton
                    size={60}
                    onVoiceResult={(text) => Alert.alert("Voice Input", text)}
                  />
                </View>
              </React.Fragment>
            );
          }

          // Hide any route you don’t want in tab bar (e.g., Profile)
          if (route.name === "Profile") return null;

          // Other tabs
          return (
            <TouchableOpacity
              key={route.key}
              onPress={() => navigation.navigate(route.name)}
              style={{ flex: 1, alignItems: "center" }}
            >
              {options.tabBarIcon &&
                options.tabBarIcon({
                  size: 24,
                  color: isFocused ? Colors.primary : Colors.text.light,
                })}
              <Text
                style={{
                  color: isFocused ? Colors.primary : Colors.text.light,
                  fontSize: 12,
                }}
              >
                {options.title || route.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#121212" }}>
      {/* Header */}
      <AppHeader />

      {/* Tabs */}
      <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <CustomTabBar {...props} />}>
        <Tabs.Screen
          name="index"
          options={{
            title: t("home"),
            tabBarIcon: ({ size, color }) => <House size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="chatbot"
          options={{
            title: t("chatbot"),
            tabBarIcon: ({ size, color }) => <MessageCircle size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="diagnostics"
          options={{
            title: t("diagnostics"),
            tabBarIcon: ({ size, color }) => <Camera size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="community"
          options={{
            title: t("community"),
            tabBarIcon: ({ size, color }) => <Users size={size} color={color} />,
          }}
        />

        {/* Hidden Profile Screen for navigation only */}
      </Tabs>
    </View>
  );
}

// ---------- Drawer Layout ----------
export default function DrawerLayout() {
  return (
    <Drawer.Navigator
  screenOptions={{
    headerShown: false,
    drawerStyle: { backgroundColor: "#1E1E1E", width: 240 },
    drawerLabelStyle: { color: "#fff" },
  }}
>
  <Drawer.Screen name="MainTabs" component={TabsLayout} />

  <Drawer.Screen name="Feedback" options={{ drawerLabel: "Feedback" }}>
    {() => <FeedbackScreen />}
  </Drawer.Screen>

  <Drawer.Screen name="Experts" options={{ drawerLabel: "Feedback" }}>
    {() => <ExpertsScreen />}
  </Drawer.Screen>

  <Drawer.Screen name="Settings" options={{ drawerLabel: "Settings" }}>
    {() => (
      <View style={styles.center}>
        <Text style={{ color: "#fff" }}>Settings Screen</Text>
      </View>
    )}
  </Drawer.Screen>

  <Drawer.Screen name="Help" options={{ drawerLabel: "Help" }}>
    {() => (
      <View style={styles.center}>
        <Text style={{ color: "#fff" }}>Help Screen</Text>
      </View>
    )}
  </Drawer.Screen>
</Drawer.Navigator>
  );
}

// ---------- Styles ----------
const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 50,
    marginBottom: -40,
    backgroundColor: "#1E1E1E",
    borderBottomWidth: 1,
    borderBottomColor: "#2A2A2A",
  },
  menuButton: { padding: 6 },
  headerCenter: { flexDirection: "row", alignItems: "center" },
  lottie: { width: 40, height: 40, marginRight: 8 },
  title: { fontSize: 25, color: "#4CAF50", marginLeft: -10 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#121212" },
  tabBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 70,
    backgroundColor: "#121212",
    borderTopColor: "#1E1E1E",
    borderTopWidth: 1,
    paddingHorizontal: 20,
  },
  micContainer: {
    position: "absolute",
    left: "56%",
    bottom: 45,
    zIndex: 10,
    transform: [{ translateX: -30 }],
  },
});
