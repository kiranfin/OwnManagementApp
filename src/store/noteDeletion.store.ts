import { create } from "zustand";
import { ToastValue } from "../components/ui/Toast";

/** How long "Rückgängig" is offered. The backend has no restore, so the delete request waits this long. */
export const UNDO_WINDOW_MS = 5000;

type PendingDeletion = ToastValue & {
  /** Sends the real delete request. */
  commit: () => void;
  /** Puts the note back into the caches. */
  restore: () => void;
};

type NoteDeletionState = {
  pending: PendingDeletion | null;
  /** Commits the running deletion at once (a second deletion starts, the toast expires). */
  flush: () => void;
  start: (deletion: Omit<PendingDeletion, "id">) => void;
  undo: () => void;
};

let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * The one deletion that can still be undone. It lives outside the screens, so the delete request
 * still goes out when the user leaves the notes right after deleting.
 */
export const useNoteDeletionStore = create<NoteDeletionState>((set, get) => ({
  flush: () => {
    clearTimeout(timer);
    const { pending } = get();
    set({ pending: null });
    pending?.commit();
  },
  pending: null,
  start: (deletion) => {
    get().flush();
    set({ pending: { ...deletion, id: Date.now() } });
    timer = setTimeout(() => get().flush(), UNDO_WINDOW_MS);
  },
  undo: () => {
    clearTimeout(timer);
    const { pending } = get();
    set({ pending: null });
    pending?.restore();
  }
}));
