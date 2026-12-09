import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type HealthConnectState = {
  /** Steps and active kcal are read from Health Connect and sent to the backend. */
  activity: boolean;
  setActivity: (activity: boolean) => void;
  setWeight: (weight: boolean) => void;
  /** Weights from Health Connect are added to the weight list, days that already have one are kept. */
  weight: boolean;
};

/** What the user connected to Health Connect. Off until switched on in Ziele. */
export const useHealthConnectStore = create<HealthConnectState>()(
  persist(
    (set) => ({
      activity: false,
      setActivity: (activity) => set({ activity }),
      setWeight: (weight) => set({ weight }),
      weight: false
    }),
    { name: "health-connect", storage: createJSONStorage(() => AsyncStorage) }
  )
);
