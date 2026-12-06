import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type HomeWidgetId = "weather" | "transit" | "todos" | "birthdays" | "canteen" | "news" | "watchlist" | "server" | "household" | "notes";

export const defaultHomeWidgetOrder: HomeWidgetId[] = [
  "weather",
  "transit",
  "todos",
  "birthdays",
  "canteen",
  "news",
  "watchlist",
  "server",
  "household",
  "notes"
];

/** Drops unknown ids and duplicates, and appends widgets that are missing (e.g. added in a newer app version). */
export function normalizeHomeWidgetOrder(order: unknown): HomeWidgetId[] {
  const known = new Set<string>(defaultHomeWidgetOrder);
  const result: HomeWidgetId[] = [];

  if (Array.isArray(order)) {
    for (const id of order) {
      if (typeof id === "string" && known.has(id) && !result.includes(id as HomeWidgetId)) result.push(id as HomeWidgetId);
    }
  }

  for (const id of defaultHomeWidgetOrder) {
    if (!result.includes(id)) result.push(id);
  }

  return result;
}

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

export const useHomeLayoutStore = create<HomeLayoutState>()(
  persist(
    (set) => ({
      move: (id, direction, visible) =>
        set((state) => {
          const order = normalizeHomeWidgetOrder(state.order);
          const from = order.indexOf(id);
          if (from < 0) return { order };
          let to = from + direction;
          while (visible && to >= 0 && to < order.length && !visible.includes(order[to])) to += direction;
          if (to < 0 || to >= order.length) return { order };
          [order[from], order[to]] = [order[to], order[from]];
          return { order };
        }),
      order: defaultHomeWidgetOrder,
      reset: () => set({ order: defaultHomeWidgetOrder })
    }),
    {
      merge: (persisted, current) => ({
        ...current,
        order: normalizeHomeWidgetOrder((persisted as Partial<HomeLayoutState> | undefined)?.order)
      }),
      name: "home-layout",
      partialize: (state) => ({ order: state.order }),
      storage: createJSONStorage(() => storage)
    }
  )
);
