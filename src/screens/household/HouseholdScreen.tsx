import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import {
  Clock3,
  Plus,
  Sparkles,
  X
} from "lucide-react-native";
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
import { StateView } from "../../components/ui/StateView";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { HouseholdTask, RecurrenceType } from "../../types";

type CreateForm = {
  icon: string;
  interval: string;
  recurrenceType: RecurrenceType;
  time: string;
  title: string;
};

const initialForm: CreateForm = {
  icon: defaultHouseholdIcon,
  interval: "14",
  recurrenceType: "WEEKLY",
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

function timeFromDate(value: string | null) {
  if (!value) return initialForm.time;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return initialForm.time;
  return `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
}

function formFromTask(task: HouseholdTask): CreateForm {
  return {
    icon: task.icon?.trim() || defaultHouseholdIcon,
    interval: `${task.interval ?? 14}`,
    recurrenceType: task.recurrenceType,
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
          <Plus color="#FFFFFF" size={18} />
          <Text style={styles.submitText}>{loading ? "Wird gespeichert..." : submitLabel}</Text>
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

export function HouseholdScreen({ route }: { route?: { params?: { editTaskId?: string } } }) {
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
        nextDueAt: nextAtTimeIso(form.time),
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
        nextDueAt: nextAtTimeIso(editForm.time),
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

  return (
    <>
      <Screen scroll={false}>
        <View style={styles.root}>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.titleHeader}>
              <View style={styles.titleRow}>
                <View style={[styles.titleIcon, { backgroundColor: colors.primary }]}>
                  <Sparkles color="#FFFFFF" size={18} />
                </View>
                <Text style={[styles.title, { color: colors.text }]}>Haushalt</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <StatPill color={colors.warning} label="fällig" value={dueCount} />
              <StatPill color={colors.success} label="ok" value={doneCount} />
              <StatPill color={colors.primary} label="gesamt" value={sortedTasks.length} />
            </View>

            {sortedTasks.length ? (
              <View style={styles.grid}>
                {sortedTasks.map((task) => (
                  <HouseholdTaskTile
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

          <Pressable
            onPress={() => setCreateOpen(true)}
            style={[styles.fab, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
          >
            <Plus color="#FFFFFF" size={24} />
          </Pressable>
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
  addButton: {
    alignItems: "center",
    borderRadius: 18,
    height: 52,
    justifyContent: "center",
    width: 52
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.48)"
  },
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
  description: {
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 21
  },
  detailActionPrimary: {
    alignItems: "center",
    borderRadius: 16,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 50
  },
  detailActionPrimaryText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900"
  },
  detailActionSecondary: {
    alignItems: "center",
    borderRadius: 16,
    height: 50,
    justifyContent: "center",
    width: 54
  },
  detailActions: {
    flexDirection: "row",
    gap: 10
  },
  detailCopy: {
    flex: 1,
    gap: 3
  },
  detailHeaderText: {
    flex: 1,
    paddingRight: 12
  },
  detailIcon: {
    alignItems: "center",
    borderRadius: 17,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  detailIconText: {
    fontSize: 24,
    lineHeight: 28
  },
  detailMeta: {
    fontSize: 13,
    fontWeight: "800"
  },
  detailPanel: {
    alignItems: "center",
    borderRadius: 20,
    flexDirection: "row",
    gap: 12,
    padding: 14
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: "900"
  },
  dragArea: {
    alignItems: "center",
    paddingBottom: 4,
    paddingTop: 12
  },
  dragHandle: {
    borderRadius: 2,
    height: 4,
    opacity: 0.3,
    width: 40
  },
  emptyButton: {
    alignItems: "center",
    borderRadius: 15,
    flexDirection: "row",
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 16
  },
  emptyButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900"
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
    fontWeight: "900"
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
  fab: {
    alignItems: "center",
    borderRadius: 18,
    bottom: -14,
    elevation: 8,
    height: 56,
    justifyContent: "center",
    position: "absolute",
    right: 16,
    shadowOffset: { height: 10, width: 0 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    width: 56
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  titleHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
    paddingTop: 8
  },
  titleIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  inputGroup: {
    gap: 8
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "900"
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  iconOption: {
    alignItems: "center",
    borderRadius: 15,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  iconGridLarge: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  iconOptionLabel: {
    fontSize: 9,
    fontWeight: "900",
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
    fontWeight: "900",
    textAlign: "center"
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end"
  },
  nameInputRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  nameTextInput: {
    flex: 1
  },
  moreButton: {
    alignItems: "center",
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    width: 24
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
    fontWeight: "800"
  },
  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: "900"
  },
  root: {
    flex: 1
  },
  sheet: {
    alignSelf: "center",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "88%",
    overflow: "hidden",
    width: "100%"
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
    fontWeight: "900",
    textTransform: "uppercase"
  },
  sheetTitle: {
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 31
  },
  statDot: {
    borderRadius: 5,
    height: 10,
    width: 10
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "800"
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
    fontWeight: "900",
    lineHeight: 24
  },
  statsRow: {
    flexDirection: "row",
    gap: 10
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
    fontWeight: "900"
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
    fontWeight: "900"
  },
  taskTile: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
    minHeight: 154,
    padding: 10,
    width: "31%"
  },
  textInput: {
    borderRadius: 16,
    fontSize: 17,
    fontWeight: "800",
    minHeight: 54,
    paddingHorizontal: 14
  },
  tileCheck: {
    alignItems: "center",
    borderRadius: 12,
    height: 28,
    justifyContent: "center",
    width: 28
  },
  tileDue: {
    flex: 1,
    fontSize: 11,
    fontWeight: "900"
  },
  tileFooter: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
    marginTop: "auto"
  },
  tileIcon: {
    alignItems: "center",
    borderRadius: 13,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  tileIconText: {
    fontSize: 18,
    lineHeight: 22
  },
  tileMeta: {
    fontSize: 11,
    fontWeight: "800"
  },
  tileTitle: {
    fontSize: 13,
    fontWeight: "900",
    lineHeight: 17,
    minHeight: 34
  },
  tileTopRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  title: {
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: 0
  },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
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
    fontWeight: "900"
  }
});
