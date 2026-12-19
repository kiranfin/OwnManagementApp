import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { financePin } from "../utils/financePin";
import { secondsLeft, waitAfterFailures } from "../utils/financeLock";

export type PinAttempt = "ok" | "wait" | "wrong";

type FinanceLockState = {
  biometric: boolean;
  enabled: boolean;
  /** Wrong tries in a row. Kept on the device, so closing the app does not reset the waits. */
  failedTries: number;
  /** The persisted state has been read. Until then the gate shows a loader instead of the module. */
  hydrated: boolean;
  /** Milliseconds timestamp until which no PIN is accepted, 0 when free. */
  lockedUntil: number;
  /** In memory only: a new app start always asks again. */
  unlockedAt: number | null;
  disable: () => Promise<void>;
  lock: () => void;
  setBiometric: (value: boolean) => void;
  setPin: (pin: string) => Promise<void>;
  tryPin: (pin: string, now?: number) => Promise<PinAttempt>;
  unlock: () => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

/** Lock of the Finanzen module: whether it is on, the biometric choice, the failed tries, and whether it is open right now. */
export const useFinanceLockStore = create<FinanceLockState>()(
  persist(
    (set, get) => ({
      biometric: false,
      disable: async () => {
        await financePin.clear();
        set({ biometric: false, enabled: false, failedTries: 0, lockedUntil: 0, unlockedAt: null });
      },
      enabled: false,
      failedTries: 0,
      hydrated: false,
      lock: () => set({ unlockedAt: null }),
      lockedUntil: 0,
      setBiometric: (biometric) => set({ biometric }),
      setPin: async (pin) => {
        await financePin.save(pin);
        // Whoever just chose the PIN is in, nobody should have to type it again right away.
        set({ enabled: true, failedTries: 0, lockedUntil: 0, unlockedAt: Date.now() });
      },
      tryPin: async (pin, now = Date.now()) => {
        if (secondsLeft(get().lockedUntil, now) > 0) return "wait";

        if (await financePin.matches(pin)) {
          set({ failedTries: 0, lockedUntil: 0, unlockedAt: now });
          return "ok";
        }

        const failedTries = get().failedTries + 1;
        set({ failedTries, lockedUntil: now + waitAfterFailures(failedTries) });
        return "wrong";
      },
      unlock: () => set({ failedTries: 0, lockedUntil: 0, unlockedAt: Date.now() }),
      unlockedAt: null
    }),
    {
      name: "finance-lock",
      onRehydrateStorage: () => () => useFinanceLockStore.setState({ hydrated: true }),
      partialize: ({ biometric, enabled, failedTries, lockedUntil }) => ({ biometric, enabled, failedTries, lockedUntil }),
      storage: createJSONStorage(() => storage)
    }
  )
);

/** True while the module is behind its PIN: the PIN is on and nobody entered it yet (or the app was away for a minute). */
export const selectFinanceLocked = (state: Pick<FinanceLockState, "enabled" | "unlockedAt">) => state.enabled && state.unlockedAt === null;
