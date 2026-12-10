import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { Snoozes } from "../notifications/requests/snooze";

type SnoozeState = {
  /** Removes a snooze, for example when the item was done. */
  clear: (key: string) => void;
  hasHydrated: boolean;
  setHasHydrated: (hasHydrated: boolean) => void;
  /** Snooze per key `<module>:<itemId>`, the reminder comes back at that ISO time. */
  snoozes: Snoozes;
  snooze: (key: string, until: Date) => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

/** Drops snoozes that have passed, so the stored record does not grow. */
export function pruneSnoozes(snoozes: Snoozes, now = new Date()): Snoozes {
  return Object.fromEntries(Object.entries(snoozes).filter(([, until]) => new Date(until) > now));
}

/**
 * Snoozed reminders ("In 15 Min.", "Später"). The reminder builders read them, so a snooze survives the scheduler
 * cancelling and planning everything again. Lives in its own store because a notification button writes to it while the app is closed.
 */
export const useNotificationSnoozeStore = create<SnoozeState>()(
  persist(
    (set) => ({
      clear: (key) =>
        set((state) => {
          const { [key]: _removed, ...rest } = state.snoozes;
          return { snoozes: rest };
        }),
      hasHydrated: false,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      snooze: (key, until) => set((state) => ({ snoozes: { ...state.snoozes, [key]: until.toISOString() } })),
      snoozes: {}
    }),
    {
      merge: (persisted, current) => ({ ...current, snoozes: pruneSnoozes((persisted as Partial<SnoozeState> | undefined)?.snoozes ?? {}) }),
      name: "notification-snoozes",
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      partialize: (state) => ({ snoozes: state.snoozes }),
      storage: createJSONStorage(() => storage)
    }
  )
);
