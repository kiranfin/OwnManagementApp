import { create } from "zustand";
import type { IconComponent, LucideIcon } from "../components/ui/icons";

/** How long a toast stays when the caller does not say. */
export const DEFAULT_TOAST_MS = 5000;

/**
 * What the toast says, shown by the color of its icon: `success` (saved, added), `info` (neutral news, offline),
 * `error` (something failed) and `deleted` (a row left, usually with "Rückgängig").
 */
export type ToastTone = "deleted" | "error" | "info" | "success";

export type ToastOptions = {
  /** Icon in front of the action label. */
  actionIcon?: LucideIcon;
  /** Label of the one action, e.g. "Rückgängig". Needs `onAction`. Pressing it also hides the toast. */
  actionLabel?: string;
  /** How long it stays visible, in milliseconds. */
  durationMs?: number;
  /** Replaces the icon of the tone, e.g. a drop for water. */
  icon?: IconComponent;
  onAction?: () => void;
  text: string;
  /** Default `info`. */
  tone?: ToastTone;
};

/**
 * A toast that is on screen. The id grows with every toast, so a host can tell a replacement from a re-render. The duration
 * is filled in, the host draws the countdown of an undo from it.
 */
export type ActiveToast = ToastOptions & { durationMs: number; id: number };

type ToastState = {
  closeSheet: () => void;
  hide: () => void;
  /** Height of the tab bar (0 when there is none). Toasts on a tab screen sit above it. */
  setTabBarHeight: (height: number) => void;
  /** Number of sheets that are open. A sheet is its own native window, so the topmost host has to draw the toast. */
  sheetDepth: number;
  show: (options: ToastOptions) => void;
  tabBarHeight: number;
  toast: ActiveToast | null;
  /** Registers an open sheet and returns its level, which is the level of the host inside it. */
  openSheet: () => number;
};

let nextId = 1;
let timer: ReturnType<typeof setTimeout> | undefined;

/** The one toast of the app. Shown by `ToastHost` (root and inside every sheet), never by a screen on its own. */
export const useToastStore = create<ToastState>((set, get) => ({
  closeSheet: () => set((state) => ({ sheetDepth: Math.max(0, state.sheetDepth - 1) })),
  hide: () => {
    clearTimeout(timer);
    set({ toast: null });
  },
  openSheet: () => {
    const level = get().sheetDepth + 1;
    set({ sheetDepth: level });
    return level;
  },
  setTabBarHeight: (height) => set({ tabBarHeight: height }),
  sheetDepth: 0,
  show: (options) => {
    clearTimeout(timer);
    const durationMs = options.durationMs ?? DEFAULT_TOAST_MS;
    set({ toast: { ...options, durationMs, id: nextId++ } });
    timer = setTimeout(() => get().hide(), durationMs);
  },
  tabBarHeight: 0,
  toast: null
}));

/** Shows a toast, replacing the one on screen (its text changes without fading out first). */
export function showToast(options: ToastOptions) {
  useToastStore.getState().show(options);
}

/** Hides the toast on screen, if any. */
export function hideToast() {
  useToastStore.getState().hide();
}
