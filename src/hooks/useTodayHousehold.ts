import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { householdApi } from "../api/household.api";
import { sortHouseholdTasks } from "../components/household/householdTask";
import { useAuthStore } from "../store/auth.store";
import { HouseholdTask } from "../types";
import { isForMe } from "../utils/people";
import { useHouseholdTaskActions } from "./useHouseholdTaskActions";

function uniqueTasks(tasks: HouseholdTask[]) {
  return tasks.filter((task, index, all) => all.findIndex((item) => item.id === task.id) === index);
}

/**
 * Household tasks for Heute with complete and delete (`useHouseholdTaskActions`), plus the task whose detail sheet is open.
 * Until the full list arrives it shows the overdue and due tasks of the dashboard.
 */
export function useTodayHousehold(fallback: { dueToday: HouseholdTask[]; overdue: HouseholdTask[] } | undefined) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const [selected, setSelected] = useState<HouseholdTask | null>(null);

  const tasks = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => householdApi.list(token),
    queryKey: ["household", userId]
  });

  const actions = useHouseholdTaskActions({
    onChanged: (task) => setSelected((current) => (current?.id === task.id ? task : current)),
    onRemoved: () => setSelected(null)
  });

  const fallbackTasks = fallback ? uniqueTasks([...fallback.overdue, ...fallback.dueToday]) : [];

  return {
    complete: actions.complete,
    completing: actions.completing,
    remove: actions.remove,
    removing: actions.removing,
    select: setSelected,
    selected,
    // Heute only shows what is for the user: assigned to them or to both.
    tasks: sortHouseholdTasks((tasks.data?.length ? tasks.data : fallbackTasks).filter((task) => isForMe(task, userId)))
  };
}
