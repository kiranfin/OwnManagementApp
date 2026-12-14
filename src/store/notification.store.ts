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

/** Choices of the early birthday reminder in days, 0 turns it off. */
export const BIRTHDAY_LEAD_OPTIONS = [0, 3, 7, 14] as const;
export const DEFAULT_BIRTHDAY_LEAD_DAYS = 7;

type NotificationSettingsState = {
  birthdaysEnabled: boolean;
  /** Days before a birthday for the early reminder (3, 7 or 14), 0 = none. A person can have their own value. */
  birthdayLeadDays: number;
  /** Time of day for birthday reminders, "HH:mm". */
  birthdayTime: string;
  enabled: boolean;
  hasHydrated: boolean;
  health: HealthReminderSettings;
  householdEnabled: boolean;
  setBirthdayLeadDays: (days: number) => void;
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
      birthdayLeadDays: DEFAULT_BIRTHDAY_LEAD_DAYS,
      birthdaysEnabled: true,
      birthdayTime: "09:00",
      enabled: true,
      hasHydrated: false,
      health: defaultHealthReminders,
      householdEnabled: true,
      setBirthdayLeadDays: (birthdayLeadDays) => set({ birthdayLeadDays }),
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
        birthdayLeadDays: state.birthdayLeadDays,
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
