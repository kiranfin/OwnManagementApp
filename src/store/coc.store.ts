import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type CocState = {
  clear: () => void;
  /** Player tag without `#`, null while the module is not set up. */
  playerTag: string | null;
  setPlayerTag: (playerTag: string) => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

/** The player of the Clash of Clans module. Remembered across app starts. */
export const useCocStore = create<CocState>()(
  persist(
    (set) => ({
      clear: () => set({ playerTag: null }),
      playerTag: null,
      setPlayerTag: (playerTag) => set({ playerTag })
    }),
    {
      name: "coc-settings",
      partialize: (state) => ({ playerTag: state.playerTag }),
      storage: createJSONStorage(() => storage)
    }
  )
);
