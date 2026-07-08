import React, { useCallback, useState } from "react";
import {
  Text,
  View,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { usePreferences } from "../../lib/PreferencesContext";
import { loadSessions } from "../../lib/history";

const PERSONALIDADES = [
  "Cálido, paciente y afectuoso",
  "Alegre y con humor",
  "Formal y respetuoso",
];

export default function Admin() {
  const { preferences, updatePreferences, isLoaded } = usePreferences();
  const [form, setForm] = useState(preferences);
  const [sessions, setSessions] = useState([]);
  const [expandedId, setExpandedId] = useState(null);

  React.useEffect(() => {
    setForm(preferences);
  }, [preferences]);

  useFocusEffect(
    useCallback(() => {
      loadSessions().then(setSessions);
    }, [])
  );

  const handleGuardar = async () => {
    await updatePreferences(form);
    Alert.alert("Listo", "Preferencias guardadas.");
  };

  const field = (label, key, options = {}) => (
    <View className="mb-4">
      <Text className="text-white text-sm mb-1">{label}</Text>
      <TextInput
        value={form[key]}
        onChangeText={(text) => setForm((f) => ({ ...f, [key]: text }))}
        className="bg-neutral-800 text-white rounded-lg p-3"
        placeholderTextColor="#888"
        multiline={options.multiline}
        {...options}
      />
    </View>
  );

  if (!isLoaded) {
    return (
      <View className="bg-black flex-1 justify-center items-center">
        <Text className="text-white">Cargando...</Text>
      </View>
    );
  }

  return (
    <ScrollView className="bg-black flex-1" contentContainerStyle={{ padding: 20, paddingTop: 60 }}>
      <Text className="text-white text-2xl font-bold mb-6">Administrador</Text>

      <Text className="text-white text-lg font-semibold mb-2">Preferencias de la IA</Text>

      {field("Nombre de la persona", "nombrePersona")}
      {field("Nombre del asistente", "nombreAsistente")}

      <View className="mb-4">
        <Text className="text-white text-sm mb-1">Personalidad</Text>
        <View className="flex-row flex-wrap gap-2">
          {PERSONALIDADES.map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setForm((f) => ({ ...f, personalidad: p }))}
              className={`px-3 py-2 rounded-full mr-2 mb-2 ${
                form.personalidad === p ? "bg-green-500" : "bg-neutral-800"
              }`}
            >
              <Text className="text-white text-xs">{p}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {field("Temas sensibles / reglas", "temasSensibles", { multiline: true })}

      <TouchableOpacity
        onPress={handleGuardar}
        className="bg-green-500 rounded-lg p-4 items-center mb-8"
      >
        <Text className="text-white font-bold">Guardar</Text>
      </TouchableOpacity>

      <Text className="text-white text-lg font-semibold mb-2">Historial de conversaciones</Text>

      {sessions.length === 0 && (
        <Text className="text-neutral-400 mb-4">Todavía no hay conversaciones registradas.</Text>
      )}

      {sessions.map((session) => {
        const isExpanded = expandedId === session.id;
        const lastMessage = session.messages[session.messages.length - 1];

        return (
          <TouchableOpacity
            key={session.id}
            onPress={() => setExpandedId(isExpanded ? null : session.id)}
            className="bg-neutral-800 rounded-lg p-3 mb-2"
          >
            <Text className="text-neutral-400 text-xs mb-1">
              {new Date(session.startedAt).toLocaleString()}
            </Text>
            <Text className="text-white" numberOfLines={isExpanded ? undefined : 1}>
              {lastMessage?.content}
            </Text>

            {isExpanded && (
              <View className="mt-3">
                {session.messages.map((m, i) => (
                  <Text key={i} className="text-neutral-300 text-sm mb-2">
                    <Text className="font-bold">
                      {m.role === "user" ? form.nombrePersona : form.nombreAsistente}:{" "}
                    </Text>
                    {m.content}
                  </Text>
                ))}
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
