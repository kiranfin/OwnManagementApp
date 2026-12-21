import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type SleepState = {
  /** The bedtime offset of the last correction in minutes (rounded to 10), kept until a second equal one confirms it. */
  lastLatencyGuess: number | null;
  setLastLatencyGuess: (value: number | null) => void;
  setSetupDone: (done: boolean) => void;
  /** The first start with the three steps was finished. Nothing reads usage events before that. */
  setupDone: boolean;
};

/** Device settings of the sleep page. The goal, latency and source live in the profile on the backend. */
export const useSleepStore = create<SleepState>()(
  persist(
    (set) => ({
      lastLatencyGuess: null,
      setLastLatencyGuess: (lastLatencyGuess) => set({ lastLatencyGuess }),
      setSetupDone: (setupDone) => set({ setupDone }),
      setupDone: false
    }),
    { name: "sleep", storage: createJSONStorage(() => AsyncStorage) }
  )
);
