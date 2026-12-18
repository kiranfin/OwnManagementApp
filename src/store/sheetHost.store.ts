import { ReactNode } from "react";
import { create } from "zustand";

export type SheetLayer = { id: string; node: ReactNode };

type SheetHostState = {
  layers: SheetLayer[];
  /** Drops a layer. Does nothing (and does not notify) when there is none. */
  removeLayer: (id: string) => void;
  /** Adds a layer on top, or replaces the content of the one with this id without changing its place. */
  setLayer: (id: string, node: ReactNode) => void;
};

/** The sheets that are open, drawn by `SheetHost` in the app root. A `BottomSheet` keeps its layer up to date on every render. */
export const useSheetHostStore = create<SheetHostState>((set, get) => ({
  layers: [],
  removeLayer: (id) => {
    if (!get().layers.some((layer) => layer.id === id)) return;
    set((state) => ({ layers: state.layers.filter((layer) => layer.id !== id) }));
  },
  setLayer: (id, node) =>
    set((state) =>
      state.layers.some((layer) => layer.id === id)
        ? { layers: state.layers.map((layer) => (layer.id === id ? { id, node } : layer)) }
        : { layers: [...state.layers, { id, node }] }
    )
}));
