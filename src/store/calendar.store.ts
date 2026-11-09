import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type CalendarSettingsState = {
  hasHydrated: boolean;
  setHasHydrated: (hasHydrated: boolean) => void;
  setSyncEnabled: (enabled: boolean) => void;
  syncEnabled: boolean;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

export const useCalendarSettingsStore = create<CalendarSettingsState>()(
  persist(
    (set) => ({
      hasHydrated: false,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setSyncEnabled: (syncEnabled) => set({ syncEnabled }),
      syncEnabled: false
    }),
    {
      name: "calendar-settings",
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      partialize: (state) => ({ syncEnabled: state.syncEnabled }),
      storage: createJSONStorage(() => storage)
    }
  )
);
