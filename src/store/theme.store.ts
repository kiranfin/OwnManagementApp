import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { colors, getThemeColors, ThemeMode } from "../theme/colors";

type ThemeState = {
  accent: string;
  mode: ThemeMode;
  setAccent: (accent: string) => void;
  setMode: (mode: ThemeMode) => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      accent: colors.primary,
      mode: "light",
      setAccent: (accent) => set({ accent }),
      setMode: (mode) => set({ mode })
    }),
    {
      name: "theme-settings",
      storage: createJSONStorage(() => storage)
    }
  )
);

export function useThemeColors() {
  const mode = useThemeStore((state) => state.mode);
  const accent = useThemeStore((state) => state.accent);

  return getThemeColors(mode, accent);
}
