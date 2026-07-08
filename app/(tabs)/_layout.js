import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { PreferencesProvider } from "../../lib/PreferencesContext";

export default function TabsLayout() {
  return (
    <PreferencesProvider>
      <Tabs screenOptions={{ headerShown: false }}>
        <Tabs.Screen
          name="index"
          options={{
            title: "Usuario",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="person-circle-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="admin"
          options={{
            title: "Administrador",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="settings-outline" color={color} size={size} />
            ),
          }}
        />
      </Tabs>
    </PreferencesProvider>
  );
}
