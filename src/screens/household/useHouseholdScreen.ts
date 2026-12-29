import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { householdApi } from "../../api/household.api";
import { normalizeHouseholdIcon } from "../../components/household/HouseholdIcon";
import { assignmentBody, firstDueIso, formFromTask, initialRoutineForm, RoutineForm } from "../../components/household/householdForm";
import { householdDueState, isHouseholdDue, sortHouseholdTasks } from "../../components/household/householdTask";
import { useHouseholdPeople, useSharedPollInterval } from "../../hooks/useHousehold";
import { useHouseholdTaskActions } from "../../hooks/useHouseholdTaskActions";
import { useHouseholdTaskCache } from "../../hooks/useHouseholdTaskCache";
import { useLinkAction } from "../../hooks/useLinkAction";
import { useClockTick } from "../../hooks/useScreenTimers";
import { showAlert } from "../../store/alert.store";
import { useAuthStore } from "../../store/auth.store";
import { HouseholdTask } from "../../types";
import { userErrorMessage } from "../../utils/errors";

const REFRESH_MS = 30_000;

/** `create` opens the form right away, `editTaskId` the routine to edit. */
export type HouseholdRouteParams = { create?: boolean; editTaskId?: string };

/** Everything Haushalt knows apart from its layout: the routines, the forms of its sheets and what changes them. */
export function useHouseholdScreen(params: HouseholdRouteParams | undefined) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const people = useHouseholdPeople();
  const { inHousehold } = people;
  const pollInterval = useSharedPollInterval();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<RoutineForm>(initialRoutineForm);
  const [editForm, setEditForm] = useState<RoutineForm>(initialRoutineForm);
  const [editingTask, setEditingTask] = useState<HouseholdTask | null>(null);
  const [handledEditTaskId, setHandledEditTaskId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<HouseholdTask | null>(null);
  // Due states depend on the clock, so the grid re-renders now and then while it is visible.
  useClockTick(REFRESH_MS);

  const tasks = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => householdApi.list(token),
    queryKey: ["household", userId],
    refetchInterval: pollInterval
  });
  const sortedTasks = useMemo(() => sortHouseholdTasks(tasks.data ?? []), [tasks.data]);
  const editTaskId = params?.editTaskId;
  // The long press on the Heute widget opens the form right away.
  useLinkAction(params?.create ? params : null, () => setCreateOpen(true));

  useEffect(() => {
    if (!editTaskId || handledEditTaskId === editTaskId || !tasks.data) return;

    const task = tasks.data.find((item) => item.id === editTaskId);
    if (!task) return;

    setEditForm(formFromTask(task));
    setEditingTask(task);
    setSelectedTask(null);
    setHandledEditTaskId(editTaskId);
  }, [editTaskId, handledEditTaskId, tasks.data]);

  const cache = useHouseholdTaskCache();

  const createMutation = useMutation({
    mutationFn: () =>
      householdApi.create(token, {
        icon: normalizeHouseholdIcon(form.icon),
        interval: form.recurrenceType === "CUSTOM_INTERVAL" ? Number(form.interval) : undefined,
        nextDueAt: firstDueIso(form),
        recurrenceType: form.recurrenceType,
        shared: inHousehold ? form.shared : undefined,
        ...assignmentBody(form, people.canAssign, people.me?.id),
        title: form.title.trim()
      }),
    onError: (error) => showAlert("Aufgabe konnte nicht erstellt werden", userErrorMessage(error)),
    onSuccess: (created) => {
      setForm(initialRoutineForm);
      setCreateOpen(false);
      cache.saved(created);
    }
  });

  const updateMutation = useMutation({
    mutationFn: (task: HouseholdTask) =>
      householdApi.update(token, task.id, {
        icon: normalizeHouseholdIcon(editForm.icon),
        interval: editForm.recurrenceType === "CUSTOM_INTERVAL" ? Number(editForm.interval) : null,
        nextDueAt: firstDueIso(editForm),
        recurrenceType: editForm.recurrenceType,
        // Only a change is sent, the backend lets just the creator make a shared routine private.
        shared: inHousehold && editForm.shared !== task.shared ? editForm.shared : undefined,
        ...assignmentBody(editForm, people.canAssign, task.assignee?.id ?? people.me?.id),
        title: editForm.title.trim()
      }),
    onError: (error) => showAlert("Aufgabe konnte nicht gespeichert werden", userErrorMessage(error)),
    onSuccess: (updated) => {
      setEditingTask(null);
      setSelectedTask(null);
      cache.saved(updated);
    }
  });

  const actions = useHouseholdTaskActions({
    onChanged: (task) => setSelectedTask((current) => (current?.id === task.id ? task : current)),
    onRemoved: () => setSelectedTask(null)
  });

  const dueCount = sortedTasks.filter(isHouseholdDue).length;
  const doneCount = sortedTasks.filter((task) => householdDueState(task).kind === "doneToday").length;
  const summary = [dueCount > 0 ? `${dueCount} fällig` : null, doneCount > 0 ? `${doneCount} erledigt` : null].filter(Boolean).join(", ");

  const openEditor = (task: HouseholdTask) => {
    setEditForm(formFromTask(task));
    setEditingTask(task);
    setSelectedTask(null);
  };

  return {
    actions,
    createMutation,
    createOpen,
    editForm,
    editingTask,
    form,
    inHousehold,
    openEditor,
    people,
    selectedTask,
    setCreateOpen,
    setEditForm,
    setEditingTask,
    setForm,
    setSelectedTask,
    sortedTasks,
    summary: summary || "Nichts fällig",
    tasks,
    updateMutation
  };
}

export type HouseholdScreenState = ReturnType<typeof useHouseholdScreen>;
