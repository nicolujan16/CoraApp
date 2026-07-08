# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Descripción del proyecto

LeloApp (nombre interno "lelo-app") es una app de Expo/React Native que funciona como compañero conversacional por voz para adultos mayores. No usa hardware dedicado: corre entera en el teléfono del usuario (iOS/Android/Web vía Expo).

## Comandos

- `npm start` — levanta el servidor de desarrollo de Expo.
- `npm run android` / `npm run ios` / `npm run web` — levanta el dev server apuntando a esa plataforma.

No hay linter, test runner ni build script configurado en `package.json`.

## Variables de entorno

La app requiere un `.env.local` (ignorado por git) con:
- `EXPO_PUBLIC_GROQ_API_KEY` — key de Groq para transcripción con Whisper.
- `EXPO_PUBLIC_LAMBDA_URL` — URL del backend Lambda que genera las respuestas del asistente (Llama 3).

Al usar el prefijo `EXPO_PUBLIC_`, estos valores quedan embebidos en el bundle cliente; no son secretos protegidos en runtime.

## Arquitectura

**Enrutamiento**: usa `expo-router` (entry point real es `expo-router/entry`, configurado en `package.json`; `App.js`/`index.js` quedan vacíos/sin usar como remanente de la plantilla base de Expo). Las rutas viven en `app/`:
- `app/_layout.js` — layout raíz (Stack sin header, StatusBar).
- `app/(tabs)/_layout.js` — layout de tabs, envuelve todo en `PreferencesProvider`.
- `app/(tabs)/index.js` — pantalla principal de usuario (interfaz de voz).
- `app/(tabs)/admin.js` — pantalla de administración (preferencias + historial de conversaciones).

**Flujo de voz** (todo en `app/(tabs)/index.js`, sin abstracción en `lib/`): la pantalla principal es una máquina de estados (`idle` → `listening` → `processing` → `speaking`) implementada con un único botón:
1. Graba audio con `expo-av` (`Audio.Recording`).
2. Envía el audio a Groq (`https://api.groq.com/openai/v1/audio/transcriptions`, modelo `whisper-large-v3`) para transcribirlo. En web se manda como Blob; en nativo como `multipart/form-data` con URI de archivo.
3. Envía el texto transcripto + `systemPrompt` (generado por `buildSystemPrompt`) al backend Lambda propio (`EXPO_PUBLIC_LAMBDA_URL`), que devuelve `{ reply }` (Llama 3).
4. Reproduce la respuesta con `expo-speech` (`Speech.speak`, forzado a `es-AR`, `rate: 0.85`).
5. Persiste la sesión completa (mensajes acumulados) vía `upsertSession` en cada turno.

**Personalización de personalidad** (`lib/preferences.js` + `lib/PreferencesContext.js`): las preferencias (`nombrePersona`, `nombreAsistente`, `personalidad`, `temasSensibles`) se guardan en `AsyncStorage` bajo la key `@lelo/preferences` y se exponen vía `PreferencesContext`/`usePreferences()`. `buildSystemPrompt(preferences)` arma el system prompt en español para el LLM a partir de esas preferencias — es el único lugar donde se define el comportamiento/tono del asistente. Todo el texto de la UI y los prompts al LLM están en español (Argentina); mantener ese idioma al tocar estos archivos.

**Historial** (`lib/history.js`): las conversaciones se guardan en `AsyncStorage` bajo `@lelo/history`, limitadas a las últimas 50 sesiones (`upsertSession`/`loadSessions`), y se listan/expanden en `app/(tabs)/admin.js`.

**Estilos**: NativeWind (Tailwind para RN) vía clases `className`. La config de contenido en `tailwind.config.js` apunta a `app/**/*.{js,jsx}` y `components/**/*` (esta última carpeta no existe todavía). `metro.config.js` envuelve la config de Expo con `withNativeWind`, usando `global.css` como entrada de Tailwind.
