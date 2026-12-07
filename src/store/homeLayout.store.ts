import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { defaultHomeWidgetOrder, HomeWidgetId, moveHomeWidget, normalizeHomeWidgetOrder } from "../utils/homeLayout";

type HomeLayoutState = {
  order: HomeWidgetId[];
  /** Swaps with the next widget in that direction. Widgets not in `visible` (e.g. server without access) are skipped. */
  move: (id: HomeWidgetId, direction: -1 | 1, visible?: HomeWidgetId[]) => void;
  reset: () => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

/** Order of the widgets below the todo calendar on Heute, persisted per device. */
export const useHomeLayoutStore = create<HomeLayoutState>()(
  persist(
    (set) => ({
      move: (id, direction, visible) => set((state) => ({ order: moveHomeWidget(state.order, id, direction, visible) })),
      order: defaultHomeWidgetOrder,
      reset: () => set({ order: defaultHomeWidgetOrder })
    }),
    {
      // Older versions also saved other keys (open fold rows). Only the order is read back.
      merge: (persisted, current) => ({ ...current, order: normalizeHomeWidgetOrder((persisted as Partial<HomeLayoutState> | undefined)?.order) }),
      name: "home-layout",
      partialize: (state) => ({ order: state.order }),
      storage: createJSONStorage(() => storage)
    }
  )
);
