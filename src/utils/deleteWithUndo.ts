import { QueryClient, QueryFilters } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { useUndoableDeletionStore } from "../store/undoableDeletion.store";
import { userErrorMessage } from "./errors";
import { haptic } from "./haptics";
import { applyOptimistic, restoreSnapshot } from "./optimistic";

type DeleteWithUndoOptions<TData> = {
  /** German title of the alert when the delete request fails after the undo time. */
  errorTitle: string;
  /** Queries holding the entry, and how they look without it. */
  filters: QueryFilters;
  /** Removes the entry from one cached value. */
  change: (data: TData) => TData;
  /** Runs once the request is done or the entry was brought back, e.g. to mark lists as old. */
  onSettled?: () => void;
  queryClient: QueryClient;
  /** The real delete request. It only starts when the undo time is over. */
  request: () => Promise<unknown>;
  /** Text of the toast, e.g. "Todo gelöscht". */
  text: string;
};

/**
 * Deletes at once and offers "Rückgängig" for a few seconds. The entry leaves the caches immediately, the request waits
 * for the undo time (the backend cannot restore) and a failure puts the entry back with a German alert.
 */
export async function deleteWithUndo<TData>({ change, errorTitle, filters, onSettled, queryClient, request, text }: DeleteWithUndoOptions<TData>) {
  haptic.medium();
  const snapshot = await applyOptimistic<TData>(queryClient, filters, change);

  useUndoableDeletionStore.getState().start({
    commit: () => {
      request()
        .catch((error: unknown) => {
          restoreSnapshot(queryClient, snapshot);
          haptic.error();
          showAlert(errorTitle, userErrorMessage(error));
        })
        .finally(() => onSettled?.());
    },
    restore: () => {
      restoreSnapshot(queryClient, snapshot);
      onSettled?.();
    },
    text
  });
}
