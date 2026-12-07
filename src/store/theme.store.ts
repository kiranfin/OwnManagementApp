import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { applyTheme } from "../theme/applyTheme";
import { AccentChoice, DEFAULT_ACCENT, parseStoredAccent } from "../theme/accent";
import { ThemeMode } from "../theme/palette";

type ThemeState = {
  accent: AccentChoice;
  mode: ThemeMode;
  setAccent: (accent: AccentChoice) => void;
  setMode: (mode: ThemeMode) => void;
};

/** Older versions stored the accent as a hex value (0), a preset id (1) or a hue (2); `parseStoredAccent` reads all shapes. */
type PersistedTheme = { accent?: unknown; mode?: ThemeMode };

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      accent: DEFAULT_ACCENT,
      mode: "light",
      setAccent: (accent) => {
        set({ accent });
        applyTheme(get().mode, accent);
      },
      setMode: (mode) => {
        set({ mode });
        applyTheme(mode, get().accent);
      }
    }),
    {
      name: "theme-settings",
      storage: createJSONStorage(() => storage),
      version: 3,
      migrate: (persisted) => {
        const old = persisted as PersistedTheme;
        return { accent: parseStoredAccent(old.accent), mode: old.mode ?? "light" };
      },
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.mode, state.accent);
      }
    }
  )
);
