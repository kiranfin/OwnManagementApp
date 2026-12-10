import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../store/auth.store";
import { HouseholdTask } from "../types";
import { removeById, replaceById } from "../utils/listCache";

/**
 * Writes the answer of a routine change straight into the cached list, so a change costs one request and the list
 * is not loaded again. The list is only marked as old for the next visit; the dashboard, which counts due routines on
 * the backend, is reloaded.
 */
export function useHouseholdTaskCache() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const queryKey = ["household", userId];

  const settle = () => {
    queryClient.invalidateQueries({ exact: true, queryKey, refetchType: "none" });
    queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  };

  return {
    removed: (id: string) => {
      queryClient.setQueryData<HouseholdTask[]>(queryKey, (current) => current && removeById(current, id));
      settle();
    },
    saved: (task: HouseholdTask) => {
      queryClient.setQueryData<HouseholdTask[]>(queryKey, (current) => current && replaceById(current, task.id, task));
      settle();
    }
  };
}
