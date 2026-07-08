import React, { useRef, useState } from "react";
import { Text, View, TouchableOpacity, ActivityIndicator, Platform } from "react-native";
import { Audio } from "expo-av";
import * as Speech from "expo-speech";
import { usePreferences } from "../../lib/PreferencesContext";
import { buildSystemPrompt } from "../../lib/preferences";
import { upsertSession } from "../../lib/history";

export default function Index() {
  const { preferences } = usePreferences();

  // Estados: 'idle' (esperando) | 'listening' (grabando) | 'processing' (pensando) | 'speaking' (hablando)
  const [appState, setAppState] = useState("idle");
  const [messages, setMessages] = useState([]);
  const [recording, setRecording] = useState(null);
  const sessionIdRef = useRef(Date.now());
  const sessionStartedAtRef = useRef(new Date().toISOString());

  // 1. Iniciar la grabación de audio
  const startRecording = async () => {
    try {
      // Pedimos permisos para usar el micrófono
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== "granted") {
        console.error("Permiso de micrófono denegado");
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(recording);
      setAppState("listening");
    } catch (err) {
      console.error("Error al iniciar grabación:", err);
    }
  };

  // 2. Detener la grabación y mandarla a transcribir
  const stopRecording = async () => {
    setAppState("processing");
    setRecording(null);

    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();

    await transcribirConWhisper(uri);
  };

  // 3. Transcribir el audio a texto usando Groq (Whisper)
  const transcribirConWhisper = async (uri) => {
    try {
      const formData = new FormData();

      if (Platform.OS === "web") {
        // En web la grabación es un blob URL: lo traemos como Blob real
        const audioBlob = await fetch(uri).then((r) => r.blob());
        formData.append("file", audioBlob, "audio.webm");
      } else {
        formData.append("file", {
          uri: uri,
          type: "audio/m4a",
          name: "audio.m4a",
        });
      }
      formData.append("model", "whisper-large-v3");

      const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.EXPO_PUBLIC_GROQ_API_KEY}`,
          // Sin Content-Type: fetch agrega el boundary de multipart automáticamente
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        console.error("Whisper devolvió error:", response.status, errorBody);
        setAppState("idle");
        return;
      }

      const data = await response.json();

      if (data.text) {
        console.log(`${preferences.nombrePersona} dijo:`, data.text);
        await enviarMensajeALambda(data.text);
      } else {
        setAppState("idle"); // Si no escuchó nada, vuelve al inicio
      }
    } catch (error) {
      console.error("Error en Whisper:", error);
      setAppState("idle");
    }
  };

  // 4. Enviar el texto transcrito a tu Lambda (Llama 3)
  const enviarMensajeALambda = async (textoDelUsuario) => {
    try {
      const nuevosMensajes = [...messages, { role: "user", content: textoDelUsuario }];
      setMessages(nuevosMensajes);

      const API_URL = process.env.EXPO_PUBLIC_LAMBDA_URL;

      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemPrompt: buildSystemPrompt(preferences),
          messages: nuevosMensajes,
        }),
      });

      const data = await response.json();

      if (data.reply) {
        const mensajesActualizados = [...nuevosMensajes, { role: "assistant", content: data.reply }];
        setMessages(mensajesActualizados);
        console.log(`${preferences.nombreAsistente} responde:`, data.reply);

        upsertSession({
          id: sessionIdRef.current,
          startedAt: sessionStartedAtRef.current,
          messages: mensajesActualizados,
        }).catch((err) => console.error("Error guardando historial:", err));

        reproducirVoz(data.reply);
      }
    } catch (error) {
      console.error("Error conectando a Lambda:", error);
      setAppState("idle");
    }
  };

  // 5. Leer el texto en voz alta usando el motor nativo del celular
  const reproducirVoz = (texto) => {
    setAppState("speaking");

    Speech.speak(texto, {
      language: "es-AR", // Fuerza el acento argentino si el motor lo soporta
      rate: 0.85,        // Un poquito más lento para que sea más fácil de entender
      onDone: () => setAppState("idle"), // Cuando termina de hablar, vuelve al inicio
      onError: () => setAppState("idle"),
    });
  };

  // UI Dinámica
  const getButtonStyles = () => {
    switch (appState) {
      case "listening": return "bg-red-500 border-8 border-red-300";
      case "processing": return "bg-yellow-400";
      case "speaking": return "bg-green-500 border-8 border-green-300";
      default: return "bg-white"; // idle
    }
  };

  const getButtonText = () => {
    switch (appState) {
      case "listening": return "Tocar para enviar";
      case "processing": return "Pensando...";
      case "speaking": return "Hablando...";
      default: return "Tocar para hablar";
    }
  };

  const handlePress = () => {
    if (appState === "idle") startRecording();
    if (appState === "listening") stopRecording();
  };

  return (
    <View className="bg-black flex-1 justify-center items-center">
      <TouchableOpacity
        onPress={handlePress}
        disabled={appState === "processing" || appState === "speaking"}
        className={`${getButtonStyles()} p-4 rounded-full h-80 w-80 flex justify-center items-center shadow-lg`}
      >
        {appState === "processing" ? (
          <ActivityIndicator size="large" color="#000" />
        ) : (
          <Text className={`${appState === "idle" ? "text-black" : "text-white"} text-3xl font-bold text-center`}>
            {getButtonText()}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
