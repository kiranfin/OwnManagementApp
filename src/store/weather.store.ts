import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type WeatherSavedLocation = {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  source: "current" | "search";
};

type WeatherSettingsState = {
  location: WeatherSavedLocation;
  setLocation: (location: WeatherSavedLocation) => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

export const defaultWeatherLocation: WeatherSavedLocation = {
  id: "stuttgart-default",
  label: "Stuttgart",
  latitude: 48.7758,
  longitude: 9.1829,
  source: "search"
};

export const useWeatherSettingsStore = create<WeatherSettingsState>()(
  persist(
    (set) => ({
      location: defaultWeatherLocation,
      setLocation: (location) => set({ location })
    }),
    {
      name: "weather-settings",
      storage: createJSONStorage(() => storage)
    }
  )
);
