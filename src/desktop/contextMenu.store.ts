import { create } from "zustand";
import { LucideIcon } from "../components/ui/icons";

export type MenuItem = { danger?: boolean; icon: LucideIcon; label: string; onSelect: () => void };

type Menu = { items: MenuItem[]; x: number; y: number };

type ContextMenuState = {
  menu: Menu | null;
  close: () => void;
  open: (menu: Menu) => void;
};

/** The one context menu of the window, drawn by `ContextMenu`. */
export const useContextMenuStore = create<ContextMenuState>((set) => ({
  menu: null,
  close: () => set({ menu: null }),
  open: (menu) => set({ menu })
}));
