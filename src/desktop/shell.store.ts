import { create } from "zustand";

/** Below this window width the sidebar shows icons only and the side panel floats over the page. */
export const NARROW_WIDTH = 1008;
export const PANEL_WIDTH = 392;

/** What the title bar can do while somebody is signed in, set by the shell. */
export type ShellChrome = {
  canGoBack: boolean;
  goBack: () => void;
  openSearch: () => void;
  toggleSidebar: () => void;
};

/** An open sheet: a `panel` sits beside the page, a `modal` blocks it. */
export type Overlay = { close: () => void; id: string; kind: "modal" | "panel" };

type ShellState = {
  chrome: ShellChrome | null;
  overlays: Overlay[];
  /** How to reload the page on screen, null when it has nothing to reload. */
  refresh: { id: string; run: () => Promise<unknown> } | null;
  addOverlay: (overlay: Overlay) => void;
  clearRefresh: (id: string) => void;
  removeOverlay: (id: string) => void;
  setChrome: (chrome: ShellChrome | null) => void;
  setRefresh: (id: string, run: () => Promise<unknown>) => void;
};

/** State the parts of the Windows shell share: title bar, sidebar, page and sheets. */
export const useShellStore = create<ShellState>((set) => ({
  chrome: null,
  overlays: [],
  refresh: null,
  addOverlay: (added) => set((state) => ({ overlays: [...state.overlays.filter((overlay) => overlay.id !== added.id), added] })),
  clearRefresh: (id) => set((state) => (state.refresh?.id === id ? { refresh: null } : state)),
  removeOverlay: (id) => set((state) => ({ overlays: state.overlays.filter((overlay) => overlay.id !== id) })),
  setChrome: (chrome) => set({ chrome }),
  setRefresh: (id, run) => set({ refresh: { id, run } })
}));
