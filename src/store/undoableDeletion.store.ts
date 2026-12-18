import { create } from "zustand";
import { RotateCcw } from "../components/ui/icons";
import { hideToast, showToast } from "./toast.store";

/** How long "Rückgängig" is offered. The backend has no restore, so the delete request waits this long. */
export const UNDO_WINDOW_MS = 5000;

type PendingDeletion = {
  /** Sends the real delete request. */
  commit: () => void;
  /** Puts the entry back into the caches. */
  restore: () => void;
};

type UndoableDeletionState = {
  pending: PendingDeletion | null;
  /** Commits the running deletion at once (a second deletion starts, the toast expires). */
  flush: () => void;
  start: (deletion: PendingDeletion & { text: string }) => void;
  undo: () => void;
};

let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * The one deletion that can still be undone (a note, todo, routine, watchlist entry or birthday). It lives outside the screens,
 * so the delete request still goes out when the user leaves the screen right after deleting.
 */
export const useUndoableDeletionStore = create<UndoableDeletionState>((set, get) => ({
  flush: () => {
    clearTimeout(timer);
    const { pending } = get();
    set({ pending: null });
    pending?.commit();
  },
  pending: null,
  start: ({ commit, restore, text }) => {
    get().flush();
    set({ pending: { commit, restore } });
    showToast({ actionIcon: RotateCcw, actionLabel: "Rückgängig", durationMs: UNDO_WINDOW_MS, onAction: () => get().undo(), text, tone: "deleted" });
    timer = setTimeout(() => get().flush(), UNDO_WINDOW_MS);
  },
  undo: () => {
    clearTimeout(timer);
    const { pending } = get();
    set({ pending: null });
    hideToast();
    pending?.restore();
  }
}));
