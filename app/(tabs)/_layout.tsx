import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

const tabIcons = {
  index: "home",
  bookings: "basket",
  reports: "gift",
  profile: "person-circle",
} as const;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#0F52BA", // Sapphire Blue for primary color
        tabBarInactiveTintColor: "#7B8794",
        tabBarStyle: {
          borderTopColor: "#E1E8F0",
          height: 66,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={tabIcons[route.name as keyof typeof tabIcons]} size={size} color={color} />
        ),
      })}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="bookings" options={{ title: "Bookings" }} />
      <Tabs.Screen name="reports" options={{ title: "Rewards" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
