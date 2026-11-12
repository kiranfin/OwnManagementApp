import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type WeatherSavedLocation = {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  name: string;
  source: "current" | "search";
};

type WeatherSettingsState = {
  activeLocationId: string;
  locations: WeatherSavedLocation[];
  removeLocation: (id: string) => void;
  setActiveLocation: (id: string) => void;
  upsertLocation: (location: WeatherSavedLocation) => void;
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
  name: "Stuttgart",
  source: "search"
};

type PersistedWeatherState = Partial<WeatherSettingsState> & {
  location?: WeatherSavedLocation;
};

export function selectActiveWeatherLocation(state: Pick<WeatherSettingsState, "activeLocationId" | "locations">) {
  return state.locations.find((location) => location.id === state.activeLocationId) ?? state.locations[0] ?? defaultWeatherLocation;
}

export const useWeatherSettingsStore = create<WeatherSettingsState>()(
  persist(
    (set) => ({
      activeLocationId: defaultWeatherLocation.id,
      locations: [defaultWeatherLocation],
      removeLocation: (id) =>
        set((state) => {
          const locations = state.locations.filter((location) => location.id !== id);
          const fallbackLocations = locations.length ? locations : [defaultWeatherLocation];
          const activeLocationId = state.activeLocationId === id ? fallbackLocations[0].id : state.activeLocationId;

          return { activeLocationId, locations: fallbackLocations };
        }),
      setActiveLocation: (activeLocationId) => set({ activeLocationId }),
      upsertLocation: (location) =>
        set((state) => {
          const exists = state.locations.some((item) => item.id === location.id);
          const locations = exists ? state.locations.map((item) => (item.id === location.id ? location : item)) : [location, ...state.locations];

          return {
            activeLocationId: location.id,
            locations
          };
        })
    }),
    {
      migrate: (persistedState) => {
        const persisted = persistedState as PersistedWeatherState | undefined;
        const legacyLocation = persisted?.location;
        const locations = persisted?.locations?.length ? persisted.locations : legacyLocation ? [legacyLocation] : [defaultWeatherLocation];
        const normalizedLocations = locations.map((location) => ({
          ...location,
          name: location.name ?? location.label.split(",")[0].trim()
        }));
        const activeLocationId = persisted?.activeLocationId ?? legacyLocation?.id ?? normalizedLocations[0].id;

        return { activeLocationId, locations: normalizedLocations };
      },
      name: "weather-settings",
      partialize: (state) => ({
        activeLocationId: state.activeLocationId,
        locations: state.locations
      }),
      storage: createJSONStorage(() => storage),
      version: 2
    }
  )
);
