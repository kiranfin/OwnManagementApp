import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { CanteenPriceGroup } from "../types";

export type CanteenFilter = "all" | "vegan" | "vegetarian" | "meat" | "fish";

type CanteenSettingsState = {
  filter: CanteenFilter;
  locationId: number;
  priceGroup: CanteenPriceGroup;
  setFilter: (filter: CanteenFilter) => void;
  setLocationId: (locationId: number) => void;
  setPriceGroup: (priceGroup: CanteenPriceGroup) => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

/** Mensa Vaihingen (Uni Stuttgart campus). */
export const DEFAULT_CANTEEN_LOCATION_ID = 2;

/** Mensa, price group and diet filter of the Kantine module. Remembered across app starts. */
export const useCanteenSettingsStore = create<CanteenSettingsState>()(
  persist(
    (set) => ({
      filter: "all",
      locationId: DEFAULT_CANTEEN_LOCATION_ID,
      priceGroup: "students",
      setFilter: (filter) => set({ filter }),
      setLocationId: (locationId) => set({ locationId }),
      setPriceGroup: (priceGroup) => set({ priceGroup })
    }),
    {
      name: "canteen-settings",
      partialize: (state) => ({ filter: state.filter, locationId: state.locationId, priceGroup: state.priceGroup }),
      storage: createJSONStorage(() => storage)
    }
  )
);
