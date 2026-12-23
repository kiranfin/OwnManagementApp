import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { IgnoredEvent } from "../utils/ignoredEvents";

type IgnoredEventsState = {
  ignore: (event: IgnoredEvent) => void;
  ignored: IgnoredEvent[];
  restore: (key: string) => void;
};

/** Device calendar entries hidden by the user. Stays on the phone, like the calendar itself. */
export const useIgnoredEventsStore = create<IgnoredEventsState>()(
  persist(
    (set) => ({
      // An ignored series covers its single dates that were ignored before, the same key is never stored twice.
      ignore: (event) =>
        set((state) => ({
          ignored: [...state.ignored.filter((other) => other.key !== event.key && !(event.series && other.key.startsWith(`${event.key}:`))), event]
        })),
      ignored: [],
      restore: (key) => set((state) => ({ ignored: state.ignored.filter((event) => event.key !== key) }))
    }),
    // AsyncStorage instead of SecureStore: the list can grow past the size SecureStore allows.
    { name: "ignored-calendar-events", storage: createJSONStorage(() => AsyncStorage) }
  )
);
