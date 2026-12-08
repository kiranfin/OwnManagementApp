import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, View } from "react-native";
import { householdApi } from "../../api/household.api";
import { CreateTaskSheet } from "../../components/household/CreateTaskSheet";
import { normalizeHouseholdIcon } from "../../components/household/HouseholdIcon";
import { HouseholdTaskDetailSheet } from "../../components/household/HouseholdTaskDetailSheet";
import { HouseholdTaskTile } from "../../components/household/HouseholdTaskTile";
import { assignmentBody, firstDueIso, formFromTask, initialRoutineForm, RoutineForm } from "../../components/household/householdForm";
import { householdDueState, isHouseholdDue, sortHouseholdTasks } from "../../components/household/householdTask";
import { Screen } from "../../components/layout/Screen";
import { Fab } from "../../components/ui/Fab";
import { Clock3 } from "../../components/ui/icons";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { useHouseholdPeople, useSharedPollInterval } from "../../hooks/useHousehold";
import { useAuthStore } from "../../store/auth.store";
import { HouseholdTask } from "../../types";
import { userErrorMessage } from "../../utils/errors";

const REFRESH_MS = 30_000;
/** Space between the tiles, matches `gap-3`. */
const GRID_GAP = 12;

type HouseholdScreenProps = {
  navigation?: { goBack(): void };
  route?: { params?: { editTaskId?: string } };
};

/** Haushalt: routines as a two column grid of status tinted tiles, create and edit sheets. */
export function HouseholdScreen({ navigation, route }: HouseholdScreenProps) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const people = useHouseholdPeople();
  const { inHousehold } = people;
  const pollInterval = useSharedPollInterval();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<RoutineForm>(initialRoutineForm);
  const [editForm, setEditForm] = useState<RoutineForm>(initialRoutineForm);
  const [editingTask, setEditingTask] = useState<HouseholdTask | null>(null);
  const [handledEditTaskId, setHandledEditTaskId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<HouseholdTask | null>(null);
  const [, setMinuteTick] = useState(0);
  // Tiles get an exact half of the measured width, so a lone tile in the last row is as wide as the others.
  const [gridWidth, setGridWidth] = useState(0);
  const tileWidth = gridWidth > 0 ? (gridWidth - GRID_GAP) / 2 : undefined;

  // Due states depend on the clock, so the grid re-renders now and then.
  useEffect(() => {
    const interval = setInterval(() => setMinuteTick((tick) => tick + 1), REFRESH_MS);
    return () => clearInterval(interval);
  }, []);

  const tasks = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => householdApi.list(token),
    queryKey: ["household", userId],
    refetchInterval: pollInterval
  });
  const sortedTasks = useMemo(() => sortHouseholdTasks(tasks.data ?? []), [tasks.data]);
  const editTaskId = route?.params?.editTaskId;

  useEffect(() => {
    if (!editTaskId || handledEditTaskId === editTaskId || !tasks.data) return;

    const task = tasks.data.find((item) => item.id === editTaskId);
    if (!task) return;

    setEditForm(formFromTask(task));
    setEditingTask(task);
    setSelectedTask(null);
    setHandledEditTaskId(editTaskId);
  }, [editTaskId, handledEditTaskId, tasks.data]);

  const invalidateHousehold = () => {
    queryClient.invalidateQueries({ queryKey: ["household"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  };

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
    onError: (error) => Alert.alert("Aufgabe konnte nicht erstellt werden", userErrorMessage(error)),
    onSuccess: () => {
      setForm(initialRoutineForm);
      setCreateOpen(false);
      invalidateHousehold();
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
    onError: (error) => Alert.alert("Aufgabe konnte nicht gespeichert werden", userErrorMessage(error)),
    onSuccess: () => {
      setEditingTask(null);
      setSelectedTask(null);
      invalidateHousehold();
    }
  });

  const completeMutation = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.complete(token, task.id),
    onError: (error) => Alert.alert("Aufgabe konnte nicht aktualisiert werden", userErrorMessage(error)),
    onSuccess: (updatedTask) => {
      setSelectedTask((current) => (current?.id === updatedTask.id ? updatedTask : current));
      invalidateHousehold();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.remove(token, task.id),
    onError: (error) => Alert.alert("Aufgabe konnte nicht gelöscht werden", userErrorMessage(error)),
    onSuccess: () => {
      setSelectedTask(null);
      invalidateHousehold();
    }
  });

  if (tasks.isLoading) return <StateView title="Haushalt wird geladen" type="loading" />;
  if (tasks.isError) {
    return <StateView actionLabel="Erneut versuchen" message={tasks.error.message} onAction={() => tasks.refetch()} title="Haushalt konnte nicht geladen werden" type="error" />;
  }

  const dueCount = sortedTasks.filter(isHouseholdDue).length;
  const doneCount = sortedTasks.filter((task) => householdDueState(task).kind === "doneToday").length;
  const summary = [dueCount > 0 ? `${dueCount} fällig` : null, doneCount > 0 ? `${doneCount} erledigt` : null].filter(Boolean).join(", ");

  return (
    <View className="flex-1">
      <Screen fab>
        <ScreenHeader
          onBack={() => navigation?.goBack()}
          subtitle={summary || "Nichts fällig"}
          title="Haushalt"
        />

        {sortedTasks.length === 0 ? (
          <StateView actionLabel="Routine anlegen" icon={Clock3} message="Lege eine Aufgabe an und hake sie im Raster ab." onAction={() => setCreateOpen(true)} title="Noch keine Routinen" />
        ) : (
          <View className="flex-row flex-wrap gap-3" onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}>
            {tileWidth
              ? sortedTasks.map((task) => (
                  <View key={task.id} style={{ width: tileWidth }}>
                    <HouseholdTaskTile
                      loading={completeMutation.isPending}
                      onComplete={() => completeMutation.mutate(task)}
                      onOpen={() => setSelectedTask(task)}
                      showPeople={inHousehold}
                      task={task}
                    />
                  </View>
                ))
              : null}
          </View>
        )}
      </Screen>

      <View className="absolute inset-x-4 bottom-4">
        <Fab label="Aufgabe" onPress={() => setCreateOpen(true)} />
      </View>

      <CreateTaskSheet
        form={form}
        loading={createMutation.isPending}
        onChange={setForm}
        onClose={() => setCreateOpen(false)}
        onSubmit={() => createMutation.mutate()}
        holder={people.me}
        members={people.canAssign ? people.members : []}
        showShared={inHousehold}
        visible={createOpen}
      />
      <CreateTaskSheet
        form={editForm}
        loading={updateMutation.isPending}
        onChange={setEditForm}
        onClose={() => setEditingTask(null)}
        onSubmit={() => {
          if (editingTask) updateMutation.mutate(editingTask);
        }}
        historyTaskId={editingTask?.id}
        holder={editingTask?.assignee ?? people.me}
        members={people.canAssign ? people.members : []}
        showShared={inHousehold}
        sheetTitle="Routine bearbeiten"
        submitLabel="Änderungen speichern"
        visible={Boolean(editingTask)}
      />
      <HouseholdTaskDetailSheet
        loading={completeMutation.isPending || deleteMutation.isPending || updateMutation.isPending}
        onClose={() => setSelectedTask(null)}
        onComplete={(task) => completeMutation.mutate(task)}
        onDelete={(task) => deleteMutation.mutate(task)}
        onEdit={(task) => {
          setEditForm(formFromTask(task));
          setEditingTask(task);
          setSelectedTask(null);
        }}
        task={selectedTask}
      />
    </View>
  );
}
