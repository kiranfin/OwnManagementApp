import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** Reminders of the Health module. Both parts are off until the user turns them on. */
export type HealthReminderSettings = {
  /** Meals without an entry at their time get a reminder. Times are "HH:mm". */
  meals: { breakfast: string; dinner: string; enabled: boolean; lunch: string };
  /** A reminder every `intervalHours` between the two hours, until the water goal is reached. */
  water: { enabled: boolean; endHour: number; intervalHours: number; startHour: number };
};

export const defaultHealthReminders: HealthReminderSettings = {
  meals: { breakfast: "10:00", dinner: "20:00", enabled: false, lunch: "14:00" },
  water: { enabled: false, endHour: 20, intervalHours: 2, startHour: 9 }
};

type NotificationSettingsState = {
  birthdaysEnabled: boolean;
  /** Time of day for birthday reminders, "HH:mm". */
  birthdayTime: string;
  enabled: boolean;
  hasHydrated: boolean;
  health: HealthReminderSettings;
  householdEnabled: boolean;
  setBirthdaysEnabled: (enabled: boolean) => void;
  setBirthdayTime: (time: string) => void;
  setEnabled: (enabled: boolean) => void;
  setHasHydrated: (hasHydrated: boolean) => void;
  setHealth: (patch: Partial<HealthReminderSettings>) => void;
  setHouseholdEnabled: (enabled: boolean) => void;
  setTodosEnabled: (enabled: boolean) => void;
  todosEnabled: boolean;
  watchlistEnabled: boolean;
  setWatchlistEnabled: (enabled: boolean) => void;
  setWatchlistTime: (time: string) => void;
  /** Time of day for Watchlist release reminders, "HH:mm". */
  watchlistTime: string;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

export const useNotificationSettingsStore = create<NotificationSettingsState>()(
  persist(
    (set) => ({
      birthdaysEnabled: true,
      birthdayTime: "09:00",
      enabled: true,
      hasHydrated: false,
      health: defaultHealthReminders,
      householdEnabled: true,
      setBirthdaysEnabled: (birthdaysEnabled) => set({ birthdaysEnabled }),
      setBirthdayTime: (birthdayTime) => set({ birthdayTime }),
      setEnabled: (enabled) => set({ enabled }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setHealth: (patch) => set((state) => ({ health: { ...state.health, ...patch } })),
      setHouseholdEnabled: (householdEnabled) => set({ householdEnabled }),
      setTodosEnabled: (todosEnabled) => set({ todosEnabled }),
      setWatchlistEnabled: (watchlistEnabled) => set({ watchlistEnabled }),
      setWatchlistTime: (watchlistTime) => set({ watchlistTime }),
      todosEnabled: true,
      watchlistEnabled: true,
      watchlistTime: "18:00"
    }),
    {
      name: "notification-settings",
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      partialize: (state) => ({
        birthdaysEnabled: state.birthdaysEnabled,
        birthdayTime: state.birthdayTime,
        enabled: state.enabled,
        health: state.health,
        householdEnabled: state.householdEnabled,
        todosEnabled: state.todosEnabled,
        watchlistEnabled: state.watchlistEnabled,
        watchlistTime: state.watchlistTime
      }),
      storage: createJSONStorage(() => storage)
    }
  )
);
