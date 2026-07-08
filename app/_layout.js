import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "../global.css";

export default function RootLayout() {
  return (
    <>
      {/* Esto pone los íconos y el texto de la barra en color blanco */}
      <StatusBar style="light" />
      
      {/* Ocultamos el header feo en todas las pantallas */}
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}