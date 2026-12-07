import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert } from "react-native";
import { householdApi } from "../api/household.api";
import { sortHouseholdTasks } from "../components/household/householdTask";
import { useAuthStore } from "../store/auth.store";
import { HouseholdTask } from "../types";

function uniqueTasks(tasks: HouseholdTask[]) {
  return tasks.filter((task, index, all) => all.findIndex((item) => item.id === task.id) === index);
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Fehler";
}

/**
 * Household tasks for Heute with complete and delete, plus the task whose detail sheet is open.
 * Until the full list arrives it shows the overdue and due tasks of the dashboard.
 */
export function useTodayHousehold(fallback: { dueToday: HouseholdTask[]; overdue: HouseholdTask[] } | undefined) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<HouseholdTask | null>(null);

  const tasks = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => householdApi.list(token),
    queryKey: ["household", userId]
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    queryClient.invalidateQueries({ queryKey: ["household"] });
  };

  const complete = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.complete(token, task.id),
    onError: (error) => Alert.alert("Aufgabe konnte nicht aktualisiert werden", errorMessage(error)),
    onSuccess: (updated) => {
      setSelected((current) => (current?.id === updated.id ? updated : current));
      refresh();
    }
  });

  const remove = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.remove(token, task.id),
    onError: (error) => Alert.alert("Aufgabe konnte nicht gelöscht werden", errorMessage(error)),
    onSuccess: () => {
      setSelected(null);
      refresh();
    }
  });

  const fallbackTasks = fallback ? uniqueTasks([...fallback.overdue, ...fallback.dueToday]) : [];

  return {
    complete: (task: HouseholdTask) => complete.mutate(task),
    completing: complete.isPending,
    remove: (task: HouseholdTask) => remove.mutate(task),
    removing: remove.isPending,
    select: setSelected,
    selected,
    tasks: sortHouseholdTasks(tasks.data?.length ? tasks.data : fallbackTasks)
  };
}
