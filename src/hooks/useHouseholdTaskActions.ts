import { useMutation, useQueryClient } from "@tanstack/react-query";
import { householdApi } from "../api/household.api";
import { useAuthStore } from "../store/auth.store";
import { HouseholdTask } from "../types";
import { completedHouseholdTask } from "../utils/householdOptimistic";
import { removeById, replaceById } from "../utils/listCache";
import { optimisticChange } from "../utils/optimistic";
import { useHouseholdTaskCache } from "./useHouseholdTaskCache";
import { usePendingIds } from "./usePendingIds";

const COMPLETE_KEY = ["household", "complete"] as const;
const REMOVE_KEY = ["household", "remove"] as const;

const taskId = (task: HouseholdTask) => task.id;

type TaskActionOptions = {
  /** The routine open in a sheet changed (optimistic copy first, then the answer, or the old one after a failure). */
  onChanged?: (task: HouseholdTask) => void;
  /** The routine was removed, so its sheet can close. */
  onRemoved?: () => void;
};

/**
 * Complete and remove for a routine, shared by the Haushalt grid and Heute. Both change the cached list at once and
 * are taken back with an alert when the request fails; the answer then replaces the placeholder. Pending state is per
 * routine (`completing`, `removing`), so a tap dims only its own tile.
 */
export function useHouseholdTaskActions({ onChanged, onRemoved }: TaskActionOptions = {}) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const cache = useHouseholdTaskCache();
  const filters = { exact: true, queryKey: ["household", user?.id] };

  const completeMutation = useMutation({
    mutationFn: async (task: HouseholdTask) => {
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

  const removeMutation = useMutation({
    mutationFn: async (task: HouseholdTask) => {
      onRemoved?.();
      const result = await optimisticChange<HouseholdTask[], { success: true }>(
        queryClient,
        filters,
        (list) => removeById(list, task.id),
        () => householdApi.remove(token, task.id),
        "Aufgabe konnte nicht gelöscht werden"
      );
      return result && task.id;
    },
    mutationKey: REMOVE_KEY,
    onSuccess: (removedId) => {
      if (removedId) cache.removed(removedId);
    }
  });

  const completing = usePendingIds(COMPLETE_KEY, taskId);
  const removing = usePendingIds(REMOVE_KEY, taskId);

  return {
    complete: (task: HouseholdTask) => completeMutation.mutate(task),
    completing,
    remove: (task: HouseholdTask) => removeMutation.mutate(task),
    removing
  };
}
