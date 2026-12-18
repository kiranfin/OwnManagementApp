import { haptic } from "../utils/haptics";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { householdApi } from "../api/household.api";
import { useAuthStore } from "../store/auth.store";
import { HouseholdTask } from "../types";
import { completedHouseholdTask } from "../utils/householdOptimistic";
import { removeById, replaceById } from "../utils/listCache";
import { deleteWithUndo } from "../utils/deleteWithUndo";
import { optimisticChange } from "../utils/optimistic";
import { useHouseholdTaskCache } from "./useHouseholdTaskCache";
import { usePendingIds } from "./usePendingIds";

const COMPLETE_KEY = ["household", "complete"] as const;

const taskId = (task: HouseholdTask) => task.id;

type TaskActionOptions = {
  /** The routine open in a sheet changed (optimistic copy first, then the answer, or the old one after a failure). */
  onChanged?: (task: HouseholdTask) => void;
  /** The routine was removed, so its sheet can close. */
  onRemoved?: () => void;
};

/**
 * Complete and remove (with undo) for a routine, shared by the Haushalt grid and Heute. Both change the cached list at once and
 * are taken back with an alert when the request fails; the answer then replaces the placeholder. Pending state is per
 * routine (`completing`), so a tap dims only its own tile.
 */
export function useHouseholdTaskActions({ onChanged, onRemoved }: TaskActionOptions = {}) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const cache = useHouseholdTaskCache();
  const filters = { exact: true, queryKey: ["household", user?.id] };

  const completeMutation = useMutation({
    mutationFn: async (task: HouseholdTask) => {
      haptic.light();
      const placeholder = completedHouseholdTask(task, new Date(), user ? { displayName: user.displayName ?? "", id: user.id } : null);
      onChanged?.(placeholder);
      const saved = await optimisticChange<HouseholdTask[], HouseholdTask>(
        queryClient,
        filters,
        (list) => replaceById(list, task.id, placeholder),
        () => householdApi.complete(token, task.id),
        "Aufgabe konnte nicht aktualisiert werden"
      );
      onChanged?.(saved ?? task);
      return saved;
    },
    mutationKey: COMPLETE_KEY,
    onSuccess: (saved) => {
      if (saved) cache.saved(saved);
    }
  });

  // Deleting hides the routine at once and waits for the undo time before the request goes out.
  const remove = (task: HouseholdTask) => {
    onRemoved?.();
    return deleteWithUndo<HouseholdTask[]>({
      change: (list) => removeById(list, task.id),
      errorTitle: "Aufgabe konnte nicht gelöscht werden",
      filters,
      queryClient,
      request: async () => {
        await householdApi.remove(token, task.id);
        cache.removed(task.id);
      },
      text: "Routine gelöscht"
    });
  };

  const completing = usePendingIds(COMPLETE_KEY, taskId);

  return {
    complete: (task: HouseholdTask) => completeMutation.mutate(task),
    completing,
    remove
  };
}
