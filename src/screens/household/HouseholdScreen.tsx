import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { CalendarDays, Clock3, Plus, X } from "../../components/ui/icons";
import { householdApi } from "../../api/household.api";
import {
  HouseholdIcon,
  householdEmojiIconOptions,
  householdLucideIconOptions,
  normalizeHouseholdIcon,
  defaultHouseholdIcon
} from "../../components/household/HouseholdIcon";
import { HouseholdTaskDetailSheet } from "../../components/household/HouseholdTaskDetailSheet";
import {
  HouseholdTaskTile,
  householdDueState,
  sortHouseholdTasks
} from "../../components/household/HouseholdTaskTile";
import { Screen } from "../../components/layout/Screen";
import { BottomSheet, BottomSheetScrollView } from "../../components/ui/BottomSheet";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { Fab } from "../../components/ui/Fab";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { HouseholdTask, RecurrenceType } from "../../types";
import { CalendarModal } from "../../components/todos/CalendarModal";
import { addDays, combineDateTime, formatDayLabel, parseIsoDate, startOfDay, toIsoDate } from "../../utils/todoDates";

type CreateForm = {
  icon: string;
  interval: string;
  recurrenceType: RecurrenceType;
  /** "YYYY-MM-DD" of the first reminder, "" = next time the chosen clock time comes around. */
  startDate: string;
  time: string;
  title: string;
};

const initialForm: CreateForm = {
  icon: defaultHouseholdIcon,
  interval: "14",
  recurrenceType: "WEEKLY",
  startDate: "",
  time: "08:00",
  title: ""
};

const recurrenceOptions: { description: string; interval?: string; key: string; label: string; value: RecurrenceType }[] = [
  { description: "jeden Tag", key: "daily", label: "Täglich", value: "DAILY" },
  { description: "alle 7 Tage", key: "weekly", label: "Woche", value: "WEEKLY" },
  { description: "alle 14 Tage", interval: "14", key: "biweekly", label: "2 Wochen", value: "CUSTOM_INTERVAL" },
  { description: "monatlich", key: "monthly", label: "Monat", value: "MONTHLY" },
  { description: "frei", key: "custom", label: "Eigen", value: "CUSTOM_INTERVAL" }
];

const timePresets = ["08:00", "13:00", "18:00", "20:00"];

function normalizeTime(value: string) {
  const match = value.trim().match(/^(\d{1,2})(?::?(\d{0,2}))?$/);
  if (!match) return initialForm.time;

  const hours = Math.max(0, Math.min(23, Number(match[1])));
  const minutes = Math.max(0, Math.min(59, Number(match[2] || 0)));

  return `${`${hours}`.padStart(2, "0")}:${`${minutes}`.padStart(2, "0")}`;
}

function localDateTimeWithOffset(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hours = `${date.getHours()}`.padStart(2, "0");
  const minutes = `${date.getMinutes()}`.padStart(2, "0");
  const timezoneOffset = -date.getTimezoneOffset();
  const sign = timezoneOffset >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(timezoneOffset);
  const offsetHours = `${Math.floor(absoluteOffset / 60)}`.padStart(2, "0");
  const offsetMinutes = `${absoluteOffset % 60}`.padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}:00${sign}${offsetHours}:${offsetMinutes}`;
}

function nextAtTimeIso(time: string) {
  const [hours, minutes] = normalizeTime(time).split(":").map(Number);
  const next = new Date();
  next.setHours(hours, minutes, 0, 0);

  if (next <= new Date()) {
    next.setDate(next.getDate() + 1);
  }

  return localDateTimeWithOffset(next);
}

/** First due moment: the chosen day at the chosen time, or the next time that clock time comes around. */
function firstDueIso(form: CreateForm) {
  const chosen = form.startDate ? combineDateTime(form.startDate, normalizeTime(form.time)) : null;
  return chosen ? localDateTimeWithOffset(chosen) : nextAtTimeIso(form.time);
}

function startOfNextMonth(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth() + 1, 1);
}

function timeFromDate(value: string | null) {
  if (!value) return initialForm.time;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return initialForm.time;
  return `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
}

function formFromTask(task: HouseholdTask): CreateForm {
  const due = task.nextDueAt ? new Date(task.nextDueAt) : null;
  return {
    icon: task.icon?.trim() || defaultHouseholdIcon,
    interval: `${task.interval ?? 14}`,
    recurrenceType: task.recurrenceType,
    // Keeps the current due day, so editing a task does not pull its next date forward.
    startDate: due && !Number.isNaN(due.getTime()) ? toIsoDate(due) : "",
    time: timeFromDate(task.nextDueAt),
    title: task.title
  };
}

function StatPill({ color, label, value }: { color: string; label: string; value: number }) {
  const colors = useThemeColors();

  return (
    <View style={[styles.statPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.statDot, { backgroundColor: color }]} />
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.muted }]}>{label}</Text>
    </View>
  );
}

function CreateTaskSheet({
  form,
  loading,
  onChange,
  onClose,
  onSubmit,
  sheetTitle = "Haushaltsaufgabe",
  submitLabel = "Aufgabe anlegen",
  visible
}: {
  form: CreateForm;
  loading: boolean;
  onChange: (form: CreateForm) => void;
  onClose: () => void;
  onSubmit: () => void;
  sheetTitle?: string;
  submitLabel?: string;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const today = startOfDay(new Date());
  const startChips = [
    { iso: "", label: "Automatisch" },
    { iso: toIsoDate(addDays(today, 1)), label: "Morgen" },
    { iso: toIsoDate(startOfNextMonth()), label: "Nächster Monat" }
  ];
  const customStart = form.startDate && !startChips.some((chip) => chip.iso === form.startDate) ? parseIsoDate(form.startDate) : null;
  const customInterval = form.recurrenceType === "CUSTOM_INTERVAL";
  const canSubmit = form.title.trim().length > 0 && (!customInterval || Number(form.interval) > 0);
  const selectedIcon = normalizeHouseholdIcon(form.icon);

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <View style={styles.sheetHeader}>
          <View>
            <Text style={[styles.sheetKicker, { color: colors.muted }]}>Neue Routine</Text>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>{sheetTitle}</Text>
          </View>
          <Pressable onPress={onClose} style={[styles.closeButton, { backgroundColor: colors.input }]}>
            <X color={colors.muted} size={15} />
          </Pressable>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.textSoft }]}>Name</Text>
          <View style={styles.nameInputRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: iconPickerOpen }}
              onPress={() => setIconPickerOpen((open) => !open)}
              style={[
                styles.iconSelectButton,
                {
                  backgroundColor: iconPickerOpen ? colors.accentSoft : colors.input,
                  borderColor: iconPickerOpen ? colors.primary : colors.border
                }
              ]}
            >
              <HouseholdIcon color={iconPickerOpen ? colors.primary : colors.muted} icon={selectedIcon} size={22} textStyle={styles.iconSelectEmoji} />
            </Pressable>
            <TextInput
              autoFocus
              onChangeText={(title) => onChange({ ...form, title })}
              placeholder="z.B. Bad putzen"
              placeholderTextColor={colors.muted}
              style={[styles.textInput, styles.nameTextInput, { backgroundColor: colors.input, color: colors.text }]}
              value={form.title}
            />
          </View>
        </View>

        {iconPickerOpen ? (
        <View style={[styles.iconSelector, { backgroundColor: colors.input }]}>
          <Text style={[styles.inputLabel, { color: colors.textSoft }]}>Lucide</Text>
          <View style={styles.iconGridLarge}>
            {householdLucideIconOptions.map((option) => {
              const active = selectedIcon === option.key;
              return (
                <Pressable
                  key={option.key}
                  accessibilityLabel={option.label}
                  onPress={() => onChange({ ...form, icon: option.key })}
                  style={[
                    styles.iconOptionLarge,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.input,
                      borderColor: active ? colors.primary : colors.border
                    }
                  ]}
                >
                  <HouseholdIcon color={active ? colors.primary : colors.muted} icon={option.key} size={20} />
                  <Text numberOfLines={1} style={[styles.iconOptionLabel, { color: active ? colors.primary : colors.muted }]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.inputLabel, { color: colors.textSoft }]}>Emoji</Text>
          <View style={styles.emojiGrid}>
            {householdEmojiIconOptions.map((icon, index) => {
              const active = selectedIcon === icon;
              return (
                <Pressable
                  key={`${icon}-${index}`}
                  onPress={() => onChange({ ...form, icon })}
                  style={[
                    styles.emojiOption,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.card,
                      borderColor: active ? colors.primary : colors.border
                    }
                  ]}
                >
                  <Text style={styles.emojiOptionText}>{icon}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        ) : null}

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.textSoft }]}>Zeitintervall</Text>
          <View style={styles.optionGrid}>
            {recurrenceOptions.map((option) => {
              const active =
                option.key === "biweekly"
                  ? form.recurrenceType === "CUSTOM_INTERVAL" && Number(form.interval) === 14
                  : option.key === "custom"
                    ? form.recurrenceType === "CUSTOM_INTERVAL" && Number(form.interval) !== 14
                    : form.recurrenceType === option.value;
              return (
                <Pressable
                  key={option.key}
                  onPress={() =>
                    onChange({
                      ...form,
                      interval: option.key === "custom" && Number(form.interval) === 14 ? "10" : option.interval ?? form.interval,
                      recurrenceType: option.value
                    })
                  }
                  style={[
                    styles.optionButton,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.input,
                      borderColor: active ? colors.primary : colors.border
                    }
                  ]}
                >
                  <Text style={[styles.optionTitle, { color: active ? colors.primary : colors.text }]}>{option.label}</Text>
                  <Text style={[styles.optionDescription, { color: active ? colors.primary : colors.muted }]}>{option.description}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {customInterval ? (
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSoft }]}>Alle wie viele Tage?</Text>
            <View style={[styles.stepper, { backgroundColor: colors.input }]}>
              <Pressable
                onPress={() => onChange({ ...form, interval: `${Math.max(1, Number(form.interval || 1) - 1)}` })}
                style={[styles.stepperButton, { backgroundColor: colors.card }]}
              >
                <Text style={[styles.stepperButtonText, { color: colors.text }]}>-</Text>
              </Pressable>
              <TextInput
                keyboardType="number-pad"
                onChangeText={(interval) => onChange({ ...form, interval: interval.replace(/\D/g, "") })}
                style={[styles.intervalInput, { color: colors.text }]}
                value={form.interval}
              />
              <Pressable
                onPress={() => onChange({ ...form, interval: `${Number(form.interval || 0) + 1}` })}
                style={[styles.stepperButton, { backgroundColor: colors.card }]}
              >
                <Text style={[styles.stepperButtonText, { color: colors.text }]}>+</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.textSoft }]}>Erste Erinnerung</Text>
          <View style={styles.timeGrid}>
            {startChips.map((chip) => {
              const active = form.startDate === chip.iso;
              return (
                <Pressable
                  key={chip.label}
                  onPress={() => onChange({ ...form, startDate: chip.iso })}
                  style={[
                    styles.timeOption,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.input,
                      borderColor: active ? colors.primary : colors.border
                    }
                  ]}
                >
                  <Text style={[styles.timeOptionText, { color: active ? colors.primary : colors.text }]}>{chip.label}</Text>
                </Pressable>
              );
            })}
            <Pressable
              accessibilityLabel="Startdatum wählen"
              onPress={() => setCalendarOpen(true)}
              style={[
                styles.timeOption,
                styles.dateChip,
                {
                  backgroundColor: customStart ? colors.accentSoft : colors.input,
                  borderColor: customStart ? colors.primary : colors.border
                }
              ]}
            >
              <CalendarDays color={customStart ? colors.primary : colors.muted} size={16} />
              {customStart ? <Text style={[styles.timeOptionText, { color: colors.primary }]}>{formatDayLabel(customStart)}</Text> : null}
            </Pressable>
          </View>
          <Text style={[styles.startHint, { color: colors.muted }]}>
            {form.startDate && parseIsoDate(form.startDate)
              ? `Die Aufgabe wird erst am ${formatDayLabel(parseIsoDate(form.startDate) as Date)} fällig.`
              : "Ohne Datum wird sie beim nächsten Erreichen der Uhrzeit fällig."}
          </Text>
        </View>

        <CalendarModal
          accent={colors.primary}
          onClose={() => setCalendarOpen(false)}
          onSelect={(startDate) => onChange({ ...form, startDate })}
          value={form.startDate}
          visible={calendarOpen}
        />

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.textSoft }]}>Uhrzeit</Text>
          <View style={styles.timeGrid}>
            {timePresets.map((time) => {
              const active = normalizeTime(form.time) === time;
              return (
                <Pressable
                  key={time}
                  onPress={() => onChange({ ...form, time })}
                  style={[
                    styles.timeOption,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.input,
                      borderColor: active ? colors.primary : colors.border
                    }
                  ]}
                >
                  <Text style={[styles.timeOptionText, { color: active ? colors.primary : colors.text }]}>{time}</Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            keyboardType="number-pad"
            maxLength={5}
            onBlur={() => onChange({ ...form, time: normalizeTime(form.time) })}
            onChangeText={(time) => onChange({ ...form, time })}
            placeholder="08:00"
            placeholderTextColor={colors.muted}
            style={[styles.textInput, styles.timeInput, { backgroundColor: colors.input, color: colors.text }]}
            value={form.time}
          />
        </View>

        <Pressable
          disabled={!canSubmit || loading}
          onPress={onSubmit}
          style={({ pressed }) => [
            styles.submitButton,
            {
              backgroundColor: colors.primary,
              opacity: !canSubmit || loading ? 0.45 : pressed ? 0.78 : 1
            }
          ]}
        >
          {loading ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Plus color="#FFFFFF" size={18} />}
          <Text style={styles.submitText}>{loading ? "Wird gespeichert" : submitLabel}</Text>
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

export function HouseholdScreen({ navigation, route }: { navigation?: any; route?: { params?: { editTaskId?: string } } }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<CreateForm>(initialForm);
  const [editForm, setEditForm] = useState<CreateForm>(initialForm);
  const [editingTask, setEditingTask] = useState<HouseholdTask | null>(null);
  const [handledEditTaskId, setHandledEditTaskId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<HouseholdTask | null>(null);
  const [filter, setFilter] = useState<"ALL" | "DUE" | "DONE">("ALL");
  const [, setMinuteTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setMinuteTick((tick) => tick + 1), 30_000);

    return () => clearInterval(interval);
  }, []);

  const tasks = useQuery({ enabled: Boolean(token && userId), queryFn: () => householdApi.list(token), queryKey: ["household", userId] });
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
        title: form.title.trim()
      }),
    onError: (error) => Alert.alert("Aufgabe konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      setForm(initialForm);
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
        title: editForm.title.trim()
      }),
    onError: (error) => Alert.alert("Aufgabe konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (updatedTask) => {
      setEditingTask(null);
      setSelectedTask(null);
      invalidateHousehold();
    }
  });

  const completeMutation = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.complete(token, task.id),
    onError: (error) => Alert.alert("Aufgabe konnte nicht aktualisiert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (updatedTask) => {
      setSelectedTask((current) => (current?.id === updatedTask.id ? updatedTask : current));
      invalidateHousehold();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.remove(token, task.id),
    onError: (error) => Alert.alert("Aufgabe konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      setSelectedTask(null);
      invalidateHousehold();
    }
  });

  if (tasks.isLoading) return <StateView title="Haushalt wird geladen" type="loading" />;
  if (tasks.isError) return <StateView message={tasks.error.message} title="Haushalt konnte nicht geladen werden" type="error" />;

  const dueCount = sortedTasks.filter((task) => !householdDueState(task, colors).done).length;
  const doneCount = sortedTasks.length - dueCount;
  const visibleTasks = sortedTasks.filter((task) => {
    if (filter === "ALL") return true;
    const done = householdDueState(task, colors).done;
    return filter === "DONE" ? done : !done;
  });

  return (
    <>
      <Screen scroll={false}>
        <View style={styles.root}>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <ScreenHeader
              onBack={() => navigation?.goBack()}
              subtitle={`${dueCount} fällig · ${doneCount} erledigt`}
              title="Haushalt"
            />

            <ChipRow>
              <Chip active={filter === "ALL"} count={sortedTasks.length} label="Alle" onPress={() => setFilter("ALL")} />
              <Chip active={filter === "DUE"} count={dueCount} dotColor={colors.warning} label="Fällig" onPress={() => setFilter("DUE")} />
              <Chip active={filter === "DONE"} count={doneCount} dotColor={colors.success} label="Erledigt" onPress={() => setFilter("DONE")} />
            </ChipRow>

            {sortedTasks.length ? (
              <View style={styles.grid}>
                {visibleTasks.map((task) => (
                  <HouseholdTaskTile
                    columns={2}
                    key={task.id}
                    loading={completeMutation.isPending}
                    onComplete={() => completeMutation.mutate(task)}
                    onOpen={() => setSelectedTask(task)}
                    task={task}
                  />
                ))}
              </View>
            ) : (
              <View style={[styles.emptyPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Clock3 color={colors.primary} size={26} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>Noch keine Routinen</Text>
                <Text style={[styles.emptyText, { color: colors.muted }]}>Lege eine Aufgabe an und markiere sie im Raster als erledigt.</Text>
              </View>
            )}
          </ScrollView>

          <Fab label="Aufgabe" onPress={() => setCreateOpen(true)} />
        </View>
      </Screen>

      <CreateTaskSheet
        form={form}
        loading={createMutation.isPending}
        onChange={setForm}
        onClose={() => setCreateOpen(false)}
        onSubmit={() => createMutation.mutate()}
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
        sheetTitle="Aufgabe bearbeiten"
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
    </>
  );
}

const styles = StyleSheet.create({
  closeButton: {
    alignItems: "center",
    borderRadius: 15,
    height: 30,
    justifyContent: "center",
    width: 30
  },
  content: {
    gap: 16,
    paddingBottom: 116
  },
  emptyPanel: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    gap: 10,
    padding: 24
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center"
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700"
  },
  dateChip: {
    flexDirection: "row",
    gap: 6
  },
  startHint: {
    fontSize: 12,
    fontWeight: "500"
  },
  emojiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  emojiOption: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  emojiOptionText: {
    fontSize: 18,
    lineHeight: 22
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between"
  },
  inputGroup: {
    gap: 8
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "700"
  },
  iconGridLarge: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  iconOptionLabel: {
    fontSize: 9,
    fontWeight: "700",
    maxWidth: "100%"
  },
  iconOptionLarge: {
    alignItems: "center",
    borderRadius: 13,
    borderWidth: 1,
    gap: 3,
    height: 54,
    justifyContent: "center",
    paddingHorizontal: 4,
    width: "23.75%"
  },
  iconSelector: {
    borderRadius: 16,
    gap: 8,
    padding: 8
  },
  iconSelectButton: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    height: 54,
    justifyContent: "center",
    width: 54
  },
  iconSelectEmoji: {
    fontSize: 22,
    lineHeight: 26
  },
  intervalInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center"
  },
  nameInputRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  nameTextInput: {
    flex: 1
  },
  optionButton: {
    borderRadius: 16,
    borderWidth: 1,
    gap: 3,
    paddingHorizontal: 12,
    paddingVertical: 11,
    width: "48.5%"
  },
  optionDescription: {
    fontSize: 11,
    fontWeight: "600"
  },
  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: "700"
  },
  root: {
    flex: 1
  },
  sheetContent: {
    gap: 18,
    paddingBottom: 22,
    paddingHorizontal: 20
  },
  sheetHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  sheetKicker: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  sheetTitle: {
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 31
  },
  statDot: {
    borderRadius: 5,
    height: 10,
    width: 10
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "600"
  },
  statPill: {
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    flex: 1,
    gap: 4,
    minHeight: 76,
    paddingHorizontal: 8,
    paddingVertical: 10
  },
  statValue: {
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 24
  },
  stepper: {
    alignItems: "center",
    borderRadius: 18,
    flexDirection: "row",
    minHeight: 58,
    padding: 6
  },
  stepperButton: {
    alignItems: "center",
    borderRadius: 15,
    height: 46,
    justifyContent: "center",
    width: 46
  },
  stepperButtonText: {
    fontSize: 22,
    fontWeight: "700"
  },
  submitButton: {
    alignItems: "center",
    borderRadius: 17,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 52
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700"
  },
  textInput: {
    borderRadius: 16,
    fontSize: 17,
    fontWeight: "600",
    minHeight: 54,
    paddingHorizontal: 14
  },
  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  timeInput: {
    fontSize: 18,
    minHeight: 50,
    textAlign: "center"
  },
  timeOption: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 42,
    paddingHorizontal: 13,
    justifyContent: "center"
  },
  timeOptionText: {
    fontSize: 14,
    fontWeight: "700"
  }
});
