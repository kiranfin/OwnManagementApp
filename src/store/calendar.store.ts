import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type CalendarSettingsState = {
  hasHydrated: boolean;
  /** Samsung / device calendar -> todos (read-only entries with a source badge). */
  importEnabled: boolean;
  setHasHydrated: (hasHydrated: boolean) => void;
  setImportEnabled: (enabled: boolean) => void;
  setSyncEnabled: (enabled: boolean) => void;
  /** Todos -> device calendar. */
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
      importEnabled: false,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setImportEnabled: (importEnabled) => set({ importEnabled }),
      setSyncEnabled: (syncEnabled) => set({ syncEnabled }),
      syncEnabled: false
    }),
    {
      name: "calendar-settings",
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      partialize: (state) => ({ importEnabled: state.importEnabled, syncEnabled: state.syncEnabled }),
      storage: createJSONStorage(() => storage)
    }
  )
);
