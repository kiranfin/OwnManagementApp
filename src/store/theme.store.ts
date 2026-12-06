import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { applyTheme } from "../theme/applyTheme";
import { AccentId, closestAccent, DEFAULT_ACCENT, ThemeMode } from "../theme/palette";

type ThemeState = {
  accent: AccentId;
  mode: ThemeMode;
  setAccent: (accent: AccentId) => void;
  setMode: (mode: ThemeMode) => void;
};

type PersistedThemeV0 = { accent?: string; mode?: ThemeMode };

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
      version: 1,
      // Version 0 stored the accent as a hex value; map it to the closest preset.
      migrate: (persisted) => {
        const old = persisted as PersistedThemeV0;
        return { accent: closestAccent(old.accent ?? ""), mode: old.mode ?? "light" };
      },
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.mode, state.accent);
      }
    }
  )
);
