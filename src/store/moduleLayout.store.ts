import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { moduleIds } from "../components/more/modules";
import { moveModule, normalizeHiddenModules, normalizeModuleOrder, toggleHiddenModule } from "../utils/moduleLayout";

type ModuleLayoutState = {
  /** Modules the user does not need. They are left out of the Module page but stay reachable from Heute. */
  hidden: string[];
  order: string[];
  /** Swaps with the next module in that direction. Modules not in `visible` (e.g. server without access) are skipped. */
  move: (id: string, direction: -1 | 1, visible?: string[]) => void;
  reset: () => void;
  toggleHidden: (id: string) => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

/** Order and visibility of the tiles on the Module page, persisted per device. */
export const useModuleLayoutStore = create<ModuleLayoutState>()(
  persist(
    (set) => ({
      hidden: [],
      move: (id, direction, visible) => set((state) => ({ order: moveModule(normalizeModuleOrder(state.order, moduleIds), id, direction, visible) })),
      order: moduleIds,
      reset: () => set({ hidden: [], order: moduleIds }),
      toggleHidden: (id) => set((state) => ({ hidden: toggleHiddenModule(state.hidden, id) }))
    }),
    {
      merge: (persisted, current) => {
        const saved = persisted as Partial<ModuleLayoutState> | undefined;
        return { ...current, hidden: normalizeHiddenModules(saved?.hidden, moduleIds), order: normalizeModuleOrder(saved?.order, moduleIds) };
      },
      name: "module-layout",
      partialize: (state) => ({ hidden: state.hidden, order: state.order }),
      storage: createJSONStorage(() => storage)
    }
  )
);
