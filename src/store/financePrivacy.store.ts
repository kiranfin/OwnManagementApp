import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type FinancePrivacyState = {
  /** The eye in the header: every amount of the module shows as "•••• €". */
  hidden: boolean;
  toggle: () => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

/** Remembers whether amounts are hidden, so the page opens the way it was left. */
export const useFinancePrivacyStore = create<FinancePrivacyState>()(
  persist(
    (set) => ({
      hidden: false,
      toggle: () => set((state) => ({ hidden: !state.hidden }))
    }),
    { name: "finance-privacy", storage: createJSONStorage(() => storage) }
  )
);
