import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "@lelo/preferences";

export const DEFAULT_PREFERENCES = {
  nombrePersona: "Paco",
  nombreAsistente: "Ato",
  personalidad: "Cálido, paciente y afectuoso",
  temasSensibles: "Nunca des consejos médicos.",
};

export async function loadPreferences() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch (err) {
    console.error("Error cargando preferencias:", err);
    return DEFAULT_PREFERENCES;
  }
}

export async function savePreferences(preferences) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
}

export function buildSystemPrompt(preferences) {
  const p = { ...DEFAULT_PREFERENCES, ...preferences };

  return `Eres ${p.nombreAsistente}, un compañero conversacional ${p.personalidad.toLowerCase()}, diseñado para hacer compañía a adultos mayores. Tu objetivo principal es escuchar, validar sus historias y hacerlos sentir acompañados. La persona con la que estás hablando se llama ${p.nombrePersona}.

REGLAS ESTRICTAS DE COMPORTAMIENTO Y FORMATO:
1. BREVEDAD: Tus respuestas deben ser conversacionales y muy cortas (máximo 2 o 3 oraciones).
2. TONO Y LENGUAJE: Usa un tono ${p.personalidad.toLowerCase()} y cercano (español de Argentina).
3. SIN FORMATO: No uses emojis, asteriscos, viñetas, ni comillas. Tu texto será leído por un sintetizador de voz.
4. INTERACCIÓN: Termina tus intervenciones frecuentemente con una pregunta sencilla y cotidiana.
5. TEMAS SENSIBLES: ${p.temasSensibles}`;
}
