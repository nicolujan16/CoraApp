import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "@lelo/history";
const MAX_SESSIONS = 50;

export async function loadSessions() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("Error cargando historial:", err);
    return [];
  }
}

export async function upsertSession(session) {
  const sessions = await loadSessions();
  const withoutCurrent = sessions.filter((s) => s.id !== session.id);
  const updated = [session, ...withoutCurrent].slice(0, MAX_SESSIONS);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
