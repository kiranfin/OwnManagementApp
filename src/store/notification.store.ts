import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type NotificationSettingsState = {
  enabled: boolean;
  hasHydrated: boolean;
  householdEnabled: boolean;
  setEnabled: (enabled: boolean) => void;
  setHasHydrated: (hasHydrated: boolean) => void;
  setHouseholdEnabled: (enabled: boolean) => void;
  setTodosEnabled: (enabled: boolean) => void;
  todosEnabled: boolean;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

export const useNotificationSettingsStore = create<NotificationSettingsState>()(
  persist(
    (set) => ({
      enabled: true,
      hasHydrated: false,
      householdEnabled: true,
      setEnabled: (enabled) => set({ enabled }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setHouseholdEnabled: (householdEnabled) => set({ householdEnabled }),
      setTodosEnabled: (todosEnabled) => set({ todosEnabled }),
      todosEnabled: true
    }),
    {
      name: "notification-settings",
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      partialize: (state) => ({
        enabled: state.enabled,
        householdEnabled: state.householdEnabled,
        todosEnabled: state.todosEnabled
      }),
      storage: createJSONStorage(() => storage)
    }
  )
);
