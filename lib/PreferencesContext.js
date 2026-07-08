import React, { createContext, useContext, useEffect, useState } from "react";
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
} from "./preferences";

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [preferences, setPreferencesState] = useState(DEFAULT_PREFERENCES);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    loadPreferences().then((prefs) => {
      setPreferencesState(prefs);
      setIsLoaded(true);
    });
  }, []);

  const updatePreferences = async (next) => {
    setPreferencesState(next);
    await savePreferences(next);
  };

  return (
    <PreferencesContext.Provider
      value={{ preferences, updatePreferences, isLoaded }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences debe usarse dentro de PreferencesProvider");
  }
  return ctx;
}
