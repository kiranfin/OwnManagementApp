import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Animated,
  GestureResponderEvent,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  StyleProp,
  Text,
  TextInput,
  View,
  ViewStyle
} from "react-native";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flame,
  GraduationCap,
  ListTodo,
  Plus,
  Trash2,
  Zap,
  X
} from "lucide-react-native";
import { todosApi } from "../../api/todos.api";
import { Screen } from "../../components/layout/Screen";
import { TodoDetailSheet } from "../../components/todos/TodoDetailSheet";
import { StateView } from "../../components/ui/StateView";
import { useTodos } from "../../hooks/useTodos";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { PriorityLane, Todo } from "../../types";

type LaneFilter = "ALL" | PriorityLane;

type TodoForm = {
  deadline: string;
  description: string;
  lane: PriorityLane;
  title: string;
};

type ToggleTodoContext = {
  previousTodos?: Todo[];
};

function laneName(lane: LaneFilter) {
  if (lane === "ALL") return "Gesamt";
  if (lane === "MAIN") return "Haupt";
  if (lane === "SIDE") return "Side";
  return "Uni / Work";
}

function laneShortName(lane: PriorityLane) {
  if (lane === "UNI_WORK") return "Uni";
  return laneName(lane);
}

function laneColor(lane: LaneFilter, colors: AppColors) {
  if (lane === "ALL") return colors.textSoft;
  if (lane === "MAIN") return colors.primary;
  if (lane === "SIDE") return colors.warning;
  return colors.success;
}

function laneIcon(lane: LaneFilter) {
  if (lane === "ALL") return ListTodo;
  if (lane === "MAIN") return Flame;
  if (lane === "SIDE") return Zap;
  return GraduationCap;
}

function startOfDay(value: Date | string) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function daysUntil(date: string | null) {
  if (!date) return null;
  return Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / 86_400_000);
}

function deadlineColor(deadline: string | null, fallback: string, colors: AppColors) {
  const days = daysUntil(deadline);
  if (days === null) return fallback;
  if (days < 0) return colors.danger;
  if (days <= 1) return colors.warning;
  return fallback;
}

function formatDeadline(deadline: string | null) {
  const days = daysUntil(deadline);
  if (days === null) return "";
  if (days < 0) return `${Math.abs(days)}d ueberfaellig`;
  if (days === 0) return "Heute";
  if (days === 1) return "Morgen";
  if (days <= 7) return `in ${days}d`;
  return new Date(deadline ?? "").toLocaleDateString("de-DE", { day: "numeric", month: "short" });
}

function toDateInput(deadline: string | null) {
  if (!deadline) return "";
  return deadline.slice(0, 10);
}

function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateInput(value: string) {
  if (!value) return new Date();
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return new Date();
  return new Date(year, month - 1, day);
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function monthTitle(date: Date) {
  return date.toLocaleDateString("de-DE", { month: "long", year: "numeric" });
}

function buildCalendarDays(month: Date) {
  const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const start = new Date(firstOfMonth);
  start.setDate(firstOfMonth.getDate() - startOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      date,
      inMonth: date.getMonth() === month.getMonth(),
      iso: toIsoDate(date)
    };
  });
}

function todoToForm(todo: Todo): TodoForm {
  return {
    deadline: toDateInput(todo.deadline),
    description: todo.description ?? "",
    lane: todo.priorityLane,
    title: todo.title
  };
}

function emptyForm(lane: PriorityLane): TodoForm {
  return {
    deadline: "",
    description: "",
    lane,
    title: ""
  };
}

function DatePickerModal({
  accent,
  onChange,
  onClose,
  value,
  visible
}: {
  accent: string;
  onChange: (value: string) => void;
  onClose: () => void;
  value: string;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const [visibleMonth, setVisibleMonth] = useState(() => parseDateInput(value));
  const todayIso = toIsoDate(new Date());
  const days = useMemo(() => buildCalendarDays(visibleMonth), [visibleMonth]);

  useEffect(() => {
    if (visible) setVisibleMonth(parseDateInput(value));
  }, [value, visible]);

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.calendarModalRoot}>
        <Pressable onPress={onClose} style={styles.calendarBackdrop} />
        <View style={[styles.calendarCard, { backgroundColor: colors.card }]}>
          <View style={styles.calendarHeader}>
            <Pressable onPress={() => setVisibleMonth((current) => addMonths(current, -1))} style={[styles.calendarNav, { backgroundColor: colors.input }]}>
              <ChevronLeft color={colors.text} size={17} />
            </Pressable>
            <Text style={[styles.calendarTitle, { color: colors.text }]}>{monthTitle(visibleMonth)}</Text>
            <Pressable onPress={() => setVisibleMonth((current) => addMonths(current, 1))} style={[styles.calendarNav, { backgroundColor: colors.input }]}>
              <ChevronRight color={colors.text} size={17} />
            </Pressable>
          </View>

          <View style={styles.weekdayGrid}>
            {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((day) => (
              <Text key={day} style={[styles.weekdayText, { color: colors.muted }]}>
                {day}
              </Text>
            ))}
          </View>

          <View style={styles.calendarGrid}>
            {days.map((day) => {
              const selected = value === day.iso;
              const today = todayIso === day.iso;
              return (
                <Pressable
                  key={day.iso}
                  onPress={() => {
                    onChange(day.iso);
                    onClose();
                  }}
                  style={[
                    styles.calendarDay,
                    {
                      backgroundColor: selected ? accent : today ? `${accent}18` : "transparent",
                      opacity: day.inMonth ? 1 : 0.35
                    }
                  ]}
                >
                  <Text style={[styles.calendarDayText, { color: selected ? "#FFFFFF" : today ? accent : colors.text }]}>
                    {day.date.getDate()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.calendarFooter, { borderColor: colors.border }]}>
            <Pressable
              onPress={() => {
                onChange("");
                onClose();
              }}
              style={[styles.calendarFooterButton, { backgroundColor: colors.input }]}
            >
              <Text style={[styles.calendarFooterText, { color: colors.muted }]}>Entfernen</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onChange(todayIso);
                onClose();
              }}
              style={[styles.calendarFooterButton, { backgroundColor: `${accent}18` }]}
            >
              <Text style={[styles.calendarFooterText, { color: accent }]}>Heute</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function DateField({
  accent,
  onChange,
  value
}: {
  accent: string;
  onChange: (value: string) => void;
  value: string;
}) {
  const colors = useThemeColors();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const label = value ? formatDeadline(value) : "Datum auswaehlen";

  return (
    <>
      <Pressable onPress={() => setCalendarOpen(true)} style={[styles.dateField, { backgroundColor: colors.input }]}>
        <CalendarDays color={value ? accent : colors.muted} size={17} />
        <View style={styles.dateFieldText}>
          <Text style={[styles.dateFieldLabel, { color: colors.muted }]}>Deadline</Text>
          <Text style={[styles.dateFieldValue, { color: value ? colors.text : colors.muted }]}>{label}</Text>
        </View>
        {value ? (
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              onChange("");
            }}
            style={[styles.dateClearButton, { backgroundColor: colors.card }]}
          >
            <X color={colors.muted} size={13} />
          </Pressable>
        ) : (
          <ChevronRight color={colors.muted} opacity={0.55} size={16} />
        )}
      </Pressable>
      <DatePickerModal accent={accent} onChange={onChange} onClose={() => setCalendarOpen(false)} value={value} visible={calendarOpen} />
    </>
  );
}

function SheetFrame({
  children,
  onClose,
  title
}: {
  children: React.ReactNode;
  onClose: () => void;
  title?: string;
}) {
  const colors = useThemeColors();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const handleRequestClose = () => {
    if (keyboardVisible) {
      Keyboard.dismiss();
      return;
    }

    onClose();
  };

  return (
    <Modal animationType="slide" onRequestClose={handleRequestClose} transparent visible>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalRoot}>
        <Pressable onPress={handleRequestClose} style={styles.backdrop} />
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={styles.dragArea}>
            <View style={[styles.dragHandle, { backgroundColor: colors.muted }]} />
          </View>
          {title ? (
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>{title}</Text>
              <Pressable onPress={onClose} style={[styles.sheetClose, { backgroundColor: colors.input }]}>
                <X color={colors.muted} size={14} />
              </Pressable>
            </View>
          ) : null}
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function LanePicker({
  colors,
  lane,
  onChange
}: {
  colors: AppColors;
  lane: PriorityLane;
  onChange: (lane: PriorityLane) => void;
}) {
  const lanes: PriorityLane[] = ["MAIN", "SIDE", "UNI_WORK"];

  return (
    <View style={styles.sheetLaneGrid}>
      {lanes.map((item) => {
        const color = laneColor(item, colors);
        const active = lane === item;
        const Icon = laneIcon(item);
        return (
          <Pressable
            key={item}
            onPress={() => onChange(item)}
            style={[
              styles.sheetLaneButton,
              {
                backgroundColor: active ? `${color}20` : "transparent",
                borderColor: active ? color : colors.border
              }
            ]}
          >
            <Icon color={active ? color : colors.muted} size={15} />
            <Text style={[styles.sheetLaneText, { color: active ? color : colors.muted }]}>{laneShortName(item)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function AnimatedCheckBox({
  checked,
  checkSize = 12,
  color,
  onPress,
  size = 24,
  style
}: {
  checked: boolean;
  checkSize?: number;
  color: string;
  onPress: (event: GestureResponderEvent) => void;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const checkScale = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const [visualChecked, setVisualChecked] = useState(checked);

  useEffect(() => {
    setVisualChecked(checked);
    Animated.spring(checkScale, {
      friction: 5,
      tension: 180,
      toValue: checked ? 1 : 0,
      useNativeDriver: true
    }).start();
  }, [checkScale, checked]);

  const animatePress = (event: GestureResponderEvent) => {
    const nextChecked = !checked;
    setVisualChecked(nextChecked);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(scale, {
          duration: 70,
          toValue: 0.82,
          useNativeDriver: true
        }),
        Animated.timing(checkScale, {
          duration: 70,
          toValue: nextChecked ? 1 : 0,
          useNativeDriver: true
        })
      ]),
      Animated.parallel([
        Animated.spring(scale, {
          friction: 3,
          tension: 220,
          toValue: 1,
          useNativeDriver: true
        }),
        Animated.spring(checkScale, {
          friction: 5,
          tension: 180,
          toValue: nextChecked ? 1 : 0,
          useNativeDriver: true
        })
      ])
    ]).start();

    onPress(event);
  };

  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={animatePress} hitSlop={8}>
      <Animated.View
        style={[
          styles.animatedCheckBox,
          style,
          {
            backgroundColor: visualChecked ? color : "transparent",
            borderColor: color,
            borderRadius: Math.max(6, size * 0.25),
            height: size,
            transform: [{ scale }],
            width: size
          }
        ]}
      >
        <Animated.View style={{ opacity: checkScale, transform: [{ scale: checkScale }] }}>
          <Check color="#FFFFFF" size={checkSize} strokeWidth={3} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

function DetailSheet({
  onClose,
  onDelete,
  onSave,
  onToggle,
  todo
}: {
  onClose: () => void;
  onDelete: (todo: Todo) => void;
  onSave: (todo: Todo, form: TodoForm) => void;
  onToggle: (todo: Todo) => void;
  todo: Todo | null;
}) {
  const colors = useThemeColors();
  const [form, setForm] = useState<TodoForm | null>(null);

  useEffect(() => {
    setForm(todo ? todoToForm(todo) : null);
  }, [todo]);

  if (!todo || !form) return null;

  const done = todo.status === "DONE";
  const accent = laneColor(form.lane, colors);

  const closeAndSave = () => {
    if (form.title.trim()) onSave(todo, form);
    onClose();
  };
  const LaneIcon = laneIcon(form.lane);

  return (
    <SheetFrame onClose={closeAndSave}>
      <ScrollView contentContainerStyle={styles.detailContent} showsVerticalScrollIndicator={false}>
        <View style={styles.detailTopRow}>
          <View style={styles.detailKicker}>
            <View style={[styles.detailLaneIcon, { backgroundColor: `${accent}18` }]}>
              <LaneIcon color={accent} size={16} />
            </View>
            <View>
              <Text style={[styles.detailEyebrow, { color: colors.muted }]}>Todo</Text>
              <Text style={[styles.detailLaneText, { color: accent }]}>{laneShortName(form.lane)}</Text>
            </View>
          </View>
          <View style={styles.detailTopActions}>
            <Pressable onPress={() => onDelete(todo)} style={[styles.sheetDelete, { backgroundColor: `${colors.danger}14` }]}>
              <Trash2 color={colors.danger} size={15} />
            </Pressable>
            <Pressable onPress={closeAndSave} style={[styles.sheetClose, { backgroundColor: colors.input }]}>
              <X color={colors.muted} size={14} />
            </Pressable>
          </View>
        </View>

        <View style={styles.detailTitleRow}>
          <AnimatedCheckBox checked={done} checkSize={13} color={accent} onPress={() => onToggle(todo)} size={28} style={styles.detailCheck} />
          <TextInput
            multiline
            onChangeText={(title) => setForm((current) => (current ? { ...current, title } : current))}
            placeholder="Titel..."
            placeholderTextColor={colors.muted}
            style={[
              styles.detailTitle,
              {
                color: colors.text,
                opacity: done ? 0.5 : 1,
                textDecorationLine: done ? "line-through" : "none"
              }
            ]}
            textAlignVertical="bottom"
            value={form.title}
          />
        </View>

        <View style={styles.sheetSection}>
          <Text style={[styles.sheetSectionLabel, { color: colors.muted }]}>Notizen</Text>
          <TextInput
            multiline
            numberOfLines={3}
            onChangeText={(description) => setForm((current) => (current ? { ...current, description } : current))}
            placeholder="Notizen hinzufuegen..."
            placeholderTextColor={colors.muted}
            style={[styles.notesInput, { backgroundColor: colors.input, color: colors.text }]}
            textAlignVertical="top"
            value={form.description}
          />
        </View>

        <View style={styles.sheetSection}>
          <Text style={[styles.sheetSectionLabel, { color: colors.muted }]}>Planung</Text>
          <DateField accent={accent} onChange={(deadline) => setForm((current) => (current ? { ...current, deadline } : current))} value={form.deadline} />
        </View>

        <View style={styles.sheetSection}>
          <Text style={[styles.sheetSectionLabel, { color: colors.muted }]}>Prio Lane</Text>
          <LanePicker colors={colors} lane={form.lane} onChange={(lane) => setForm((current) => (current ? { ...current, lane } : current))} />
        </View>
      </ScrollView>

    </SheetFrame>
  );
}

function AddSheet({
  activeLane,
  onAdd,
  onClose
}: {
  activeLane: PriorityLane;
  onAdd: (form: TodoForm) => void;
  onClose: () => void;
}) {
  const colors = useThemeColors();
  const [form, setForm] = useState(() => emptyForm(activeLane));
  const accent = laneColor(form.lane, colors);

  useEffect(() => {
    setForm(emptyForm(activeLane));
  }, [activeLane]);

  const submit = () => {
    if (!form.title.trim()) return;
    onAdd(form);
  };

  return (
    <SheetFrame onClose={onClose} title="Todo hinzufuegen">
      <View style={styles.addContent}>
        <View style={styles.sheetSection}>
          <Text style={[styles.sheetSectionLabel, { color: colors.muted }]}>Titel</Text>
          <TextInput
            onChangeText={(title) => setForm((current) => ({ ...current, title }))}
            placeholder="Titel*"
            placeholderTextColor={colors.muted}
            style={[styles.formInput, { backgroundColor: colors.input, color: colors.text }]}
            value={form.title}
          />
        </View>

        <View style={styles.sheetSection}>
          <Text style={[styles.sheetSectionLabel, { color: colors.muted }]}>Notizen</Text>
          <TextInput
            multiline
            numberOfLines={2}
            onChangeText={(description) => setForm((current) => ({ ...current, description }))}
            placeholder="Optional"
            placeholderTextColor={colors.muted}
            style={[styles.formInput, styles.formTextarea, { backgroundColor: colors.input, color: colors.text }]}
            textAlignVertical="top"
            value={form.description}
          />
        </View>

        <View style={styles.sheetSection}>
          <Text style={[styles.sheetSectionLabel, { color: colors.muted }]}>Prio Lane</Text>
          <LanePicker colors={colors} lane={form.lane} onChange={(lane) => setForm((current) => ({ ...current, lane }))} />
        </View>

        <View style={styles.sheetSection}>
          <Text style={[styles.sheetSectionLabel, { color: colors.muted }]}>Planung</Text>
          <DateField accent={accent} onChange={(deadline) => setForm((current) => ({ ...current, deadline }))} value={form.deadline} />
        </View>

        <Pressable onPress={submit} style={[styles.addSubmit, { backgroundColor: accent }]}>
          <Text style={styles.addSubmitText}>Hinzufuegen</Text>
        </Pressable>
      </View>
    </SheetFrame>
  );
}

export function TodosScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const todos = useTodos();
  const queryClient = useQueryClient();
  const [activeLane, setActiveLane] = useState<LaneFilter>("ALL");
  const [showAdd, setShowAdd] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["todos"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  };

  const createMutation = useMutation({
    mutationFn: (form: TodoForm) =>
      todosApi.create(token, {
        deadline: form.deadline.trim() || undefined,
        description: form.description.trim() || undefined,
        priorityLane: form.lane,
        title: form.title.trim()
      }),
    onError: (error) => Alert.alert("Todo konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      refresh();
      setShowAdd(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ form, todo }: { form: TodoForm; todo: Todo }) =>
      todosApi.update(token, todo.id, {
        deadline: form.deadline.trim() || null,
        description: form.description.trim() || null,
        priorityLane: form.lane,
        title: form.title.trim()
      }),
    onError: (error) => Alert.alert("Todo konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: refresh
  });

  const toggleMutation = useMutation<Todo, Error, Todo, ToggleTodoContext>({
    mutationFn: (todo: Todo) => (todo.status === "DONE" ? todosApi.reopen(token, todo.id) : todosApi.complete(token, todo.id)),
    onError: (error, _todo, context) => {
      if (context?.previousTodos) {
        queryClient.setQueryData(["todos"], context.previousTodos);
      }

      Alert.alert("Todo konnte nicht aktualisiert werden", error instanceof Error ? error.message : "Fehler");
    },
    onMutate: async (todo) => {
      await queryClient.cancelQueries({ queryKey: ["todos"] });

      const previousTodos = queryClient.getQueryData<Todo[]>(["todos"]);
      const nextStatus = todo.status === "DONE" ? "OPEN" : "DONE";
      const completedAt = nextStatus === "DONE" ? new Date().toISOString() : null;

      const updateTodo = (item: Todo): Todo =>
        item.id === todo.id
          ? {
              ...item,
              completedAt,
              status: nextStatus
            }
          : item;

      queryClient.setQueryData<Todo[]>(["todos"], (current) => current?.map(updateTodo) ?? current);
      setSelectedTodo((current) => (current?.id === todo.id ? updateTodo(current) : current));

      return { previousTodos };
    },
    onSettled: refresh
  });

  const deleteMutation = useMutation({
    mutationFn: (todo: Todo) => todosApi.remove(token, todo.id),
    onError: (error) => Alert.alert("Todo konnte nicht geloescht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      refresh();
      setSelectedTodo(null);
    }
  });

  const laneConfigs = useMemo(
    () =>
      (["ALL", "MAIN", "SIDE", "UNI_WORK"] as LaneFilter[]).map((lane) => ({
        color: laneColor(lane, colors),
        Icon: laneIcon(lane),
        key: lane,
        label: laneName(lane)
      })),
    [colors]
  );
  const activeLaneConfig = laneConfigs.find((lane) => lane.key === activeLane) ?? laneConfigs[0];

  const laneTodos = useMemo(() => {
    const items = todos.data ?? [];
    if (activeLane === "ALL") return items;
    return items.filter((todo) => todo.priorityLane === activeLane);
  }, [activeLane, todos.data]);
  const openTodos = useMemo(
    () =>
      laneTodos
        .filter((todo) => todo.status !== "DONE")
        .sort((a, b) => {
          if (a.deadline && b.deadline) return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
          if (a.deadline) return -1;
          if (b.deadline) return 1;
          return 0;
        }),
    [laneTodos]
  );
  const completedTodos = useMemo(() => laneTodos.filter((todo) => todo.status === "DONE"), [laneTodos]);

  if (todos.isLoading) return <StateView title="Todos werden geladen" type="loading" />;
  if (todos.isError) return <StateView message={todos.error.message} title="Todos konnten nicht geladen werden" type="error" />;

  const ActiveLaneIcon = activeLaneConfig.Icon;
  const screenAccent = activeLane === "ALL" ? colors.primary : activeLaneConfig.color;

  return (
    <Screen scroll={false}>
      <View style={styles.root}>
        <View style={styles.titleRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation?.goBack()}
            style={[styles.backButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <ArrowLeft color={colors.text} size={18} />
          </Pressable>
          <View style={[styles.titleIcon, { backgroundColor: colors.primary }]}>
            <ListTodo color="#FFFFFF" size={18} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Todos</Text>
        </View>

        <View style={[styles.laneSelector, { backgroundColor: colors.background }]}>
          <View style={styles.laneGrid}>
            {laneConfigs.map((lane) => {
              const open = (todos.data ?? []).filter((todo) => (lane.key === "ALL" || todo.priorityLane === lane.key) && todo.status !== "DONE").length;
              const active = activeLane === lane.key;
              const Icon = lane.Icon;
              return (
                <Pressable
                  key={lane.key}
                  onPress={() => setActiveLane(lane.key)}
                  style={[
                    styles.segmentTab,
                    {
                      backgroundColor: active ? colors.card : "transparent",
                      borderColor: active ? colors.border : "transparent"
                    }
                  ]}
                >
                  <Icon color={active ? lane.color : colors.muted} size={14} />
                  <Text style={[styles.segmentLabel, { color: active ? colors.text : colors.muted }]}>{lane.label}</Text>
                  <Text style={[styles.segmentCount, { color: active ? lane.color : colors.muted }]}>{open}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false} style={styles.list}>
          {openTodos.length === 0 && completedTodos.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: `${screenAccent}15` }]}>
                <ActiveLaneIcon color={screenAccent} size={30} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Keine Todos</Text>
              <Text style={[styles.emptyMeta, { color: colors.muted }]}>Tippe auf + um eins hinzuzufuegen</Text>
            </View>
          ) : null}

          {openTodos.length === 0 && completedTodos.length > 0 ? (
            <View style={styles.allDone}>
              <CheckCircle2 color={screenAccent} size={36} />
              <Text style={[styles.allDoneText, { color: colors.text }]}>Alles erledigt!</Text>
            </View>
          ) : null}

          <View style={styles.openList}>
            {openTodos.map((todo) => {
              const itemColor = laneColor(todo.priorityLane, colors);
              const dueColor = deadlineColor(todo.deadline, itemColor, colors);
              return (
                <View key={todo.id}>
                  <Pressable
                    onPress={() => setSelectedTodo(todo)}
                    style={({ pressed }) => [
                      styles.todoRow,
                      {
                        backgroundColor: pressed ? colors.input : colors.card,
                        borderColor: colors.border
                      }
                    ]}
                  >
                    <AnimatedCheckBox
                      checked={false}
                      color={itemColor}
                      onPress={(event) => {
                        event.stopPropagation();
                        toggleMutation.mutate(todo);
                      }}
                      style={styles.todoCheck}
                    />
                    <View style={styles.todoBody}>
                      <Text numberOfLines={1} style={[styles.todoTitle, { color: colors.text }]}>
                        {todo.title}
                      </Text>
                      {todo.description ? (
                        <Text numberOfLines={1} style={[styles.todoDescription, { color: colors.muted }]}>
                          {todo.description}
                        </Text>
                      ) : null}
                    </View>
                    {todo.deadline ? (
                      <View style={[styles.deadlinePill, { backgroundColor: `${dueColor}18` }]}>
                        <Text style={[styles.deadlineText, { color: dueColor }]}>{formatDeadline(todo.deadline)}</Text>
                      </View>
                    ) : (
                      <ChevronRight color={colors.muted} opacity={0.4} size={14} />
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>

          {completedTodos.length > 0 ? (
            <View style={styles.completedBlock}>
              <Pressable onPress={() => setShowCompleted((value) => !value)} style={styles.completedToggle}>
                <View style={[styles.completedLine, { backgroundColor: colors.border }]} />
                <View style={styles.completedLabel}>
                  {showCompleted ? <ChevronUp color={colors.muted} size={13} /> : <ChevronDown color={colors.muted} size={13} />}
                  <Text style={[styles.completedText, { color: colors.muted }]}>{completedTodos.length} erledigt</Text>
                </View>
                <View style={[styles.completedLine, { backgroundColor: colors.border }]} />
              </Pressable>

              {showCompleted
                ? completedTodos.map((todo) => (
                    <View key={todo.id}>
                      <Pressable
                        onPress={() => setSelectedTodo(todo)}
                        style={({ pressed }) => [
                          styles.todoRow,
                          styles.completedRow,
                          {
                            backgroundColor: pressed ? colors.input : colors.card,
                            borderColor: colors.border
                          }
                        ]}
                      >
                        <AnimatedCheckBox
                          checked
                          checkSize={11}
                          color={laneColor(todo.priorityLane, colors)}
                          onPress={(event) => {
                            event.stopPropagation();
                            toggleMutation.mutate(todo);
                          }}
                          style={styles.todoCheck}
                        />
                        <Text numberOfLines={1} style={[styles.completedTodoTitle, { color: colors.text }]}>
                          {todo.title}
                        </Text>
                        {todo.deadline ? (
                          <View style={[styles.completedDeadline, { backgroundColor: colors.input }]}>
                            <Text style={[styles.completedDeadlineText, { color: colors.muted }]}>{formatDeadline(todo.deadline)}</Text>
                          </View>
                        ) : null}
                      </Pressable>
                    </View>
                  ))
                : null}
            </View>
          ) : null}

          <View style={styles.bottomSpacer} />
        </ScrollView>

        <Pressable
          onPress={() => setShowAdd(true)}
          style={[styles.fab, { backgroundColor: screenAccent, shadowColor: screenAccent }]}
        >
          <Plus color="#FFFFFF" size={24} />
        </Pressable>

        {showAdd ? <AddSheet activeLane={activeLane === "ALL" ? "MAIN" : activeLane} onAdd={(form) => createMutation.mutate(form)} onClose={() => setShowAdd(false)} /> : null}
        <TodoDetailSheet
          onClose={() => setSelectedTodo(null)}
          onDelete={(todo) => deleteMutation.mutate(todo)}
          onSave={(todo, form) => updateMutation.mutate({ form, todo })}
          onToggle={(todo) => toggleMutation.mutate(todo)}
          todo={selectedTodo}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  addContent: {
    gap: 12,
    paddingBottom: 32,
    paddingHorizontal: 20,
    paddingTop: 4
  },
  addSubmit: {
    alignItems: "center",
    borderRadius: 16,
    height: 48,
    justifyContent: "center",
    marginTop: 2
  },
  addSubmitText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900"
  },
  allDone: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 24,
    paddingVertical: 32
  },
  allDoneText: {
    fontSize: 15,
    fontWeight: "900"
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)"
  },
  bottomSpacer: {
    height: 116
  },
  backButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  animatedCheckBox: {
    alignItems: "center",
    borderWidth: 2,
    justifyContent: "center",
    marginTop: 0
  },
  completedBlock: {
    marginTop: 8
  },
  completedDeadline: {
    borderRadius: 999,
    opacity: 0.65,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  completedDeadlineText: {
    fontSize: 11,
    fontWeight: "900"
  },
  completedLabel: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5
  },
  completedLine: {
    flex: 1,
    height: 1
  },
  completedRow: {},
  completedText: {
    fontSize: 13,
    fontWeight: "800"
  },
  completedTodoTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "800",
    includeFontPadding: false,
    lineHeight: 20,
    opacity: 0.45,
    textDecorationLine: "line-through"
  },
  completedToggle: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    paddingVertical: 12
  },
  calendarBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.36)"
  },
  calendarCard: {
    borderRadius: 24,
    elevation: 10,
    padding: 16,
    shadowColor: "#000000",
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    width: "88%"
  },
  calendarDay: {
    alignItems: "center",
    borderRadius: 12,
    height: 40,
    justifyContent: "center",
    width: "14.285%"
  },
  calendarDayText: {
    fontSize: 14,
    fontWeight: "900"
  },
  calendarFooter: {
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    paddingTop: 12
  },
  calendarFooterButton: {
    alignItems: "center",
    borderRadius: 14,
    flex: 1,
    height: 42,
    justifyContent: "center"
  },
  calendarFooterText: {
    fontSize: 13,
    fontWeight: "900"
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 4
  },
  calendarHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14
  },
  calendarModalRoot: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center"
  },
  calendarNav: {
    alignItems: "center",
    borderRadius: 13,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  calendarTitle: {
    fontSize: 17,
    fontWeight: "900",
    textTransform: "capitalize"
  },
  dateClearButton: {
    alignItems: "center",
    borderRadius: 11,
    height: 26,
    justifyContent: "center",
    width: 26
  },
  dateField: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  dateFieldLabel: {
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 2
  },
  dateFieldText: {
    flex: 1
  },
  dateFieldValue: {
    fontSize: 14,
    fontWeight: "900"
  },
  deadlinePill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  deadlineText: {
    fontSize: 12,
    fontWeight: "900"
  },
  detailCheck: {
    marginTop: 4
  },
  detailContent: {
    gap: 16,
    paddingBottom: 18,
    paddingHorizontal: 20
  },
  detailEyebrow: {
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  detailKicker: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  detailLaneIcon: {
    alignItems: "center",
    borderRadius: 13,
    height: 38,
    justifyContent: "center",
    width: 38
  },
  detailLaneText: {
    fontSize: 14,
    fontWeight: "900"
  },
  detailTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: "900",
    includeFontPadding: false,
    lineHeight: 28,
    minHeight: 32,
    paddingBottom: 0,
    paddingTop: 0
  },
  detailTitleRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    marginBottom: 0
  },
  detailTopRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16
  },
  detailTopActions: {
    flexDirection: "row",
    gap: 8
  },
  divider: {
    height: 1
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
  emptyIcon: {
    alignItems: "center",
    borderRadius: 24,
    height: 64,
    justifyContent: "center",
    marginBottom: 2,
    width: 64
  },
  emptyMeta: {
    fontSize: 14,
    fontWeight: "700"
  },
  emptyState: {
    alignItems: "center",
    gap: 5,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 56
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "900"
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
  formInput: {
    borderRadius: 14,
    fontSize: 14,
    fontWeight: "800",
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  formTextarea: {
    minHeight: 76
  },
  laneGrid: {
    backgroundColor: "transparent",
    flexDirection: "row",
    gap: 6
  },
  laneSelector: {
    paddingBottom: 10,
    paddingTop: 10
  },
  list: {
    flex: 1
  },
  listContent: {
    paddingTop: 12
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end"
  },
  notesInput: {
    borderRadius: 18,
    fontSize: 14,
    fontWeight: "700",
    minHeight: 92,
    padding: 14
  },
  openList: {
    paddingHorizontal: 0
  },
  root: {
    flex: 1,
    gap: 0
  },
  sheet: {
    alignSelf: "center",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "88%",
    overflow: "hidden",
    width: "100%"
  },
  sheetClose: {
    alignItems: "center",
    borderRadius: 14,
    height: 28,
    justifyContent: "center",
    width: 28
  },
  sheetDelete: {
    alignItems: "center",
    borderRadius: 14,
    height: 28,
    justifyContent: "center",
    width: 28
  },
  sheetHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 14,
    paddingHorizontal: 20
  },
  sheetLaneButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 6
  },
  sheetLaneGrid: {
    flexDirection: "row",
    gap: 8
  },
  sheetLaneText: {
    fontSize: 12,
    fontWeight: "900",
    textAlign: "center"
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "900"
  },
  sheetSection: {
    gap: 8
  },
  sheetSectionLabel: {
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  title: {
    fontSize: 30,
    fontWeight: "900"
  },
  titleIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 4,
    paddingTop: 8
  },
  todoBody: {
    flex: 1,
    minWidth: 0
  },
  todoCheck: {
    marginTop: 0
  },
  todoDescription: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3
  },
  todoRow: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 14
  },
  todoTitle: {
    fontSize: 14,
    fontWeight: "900",
    includeFontPadding: false,
    lineHeight: 20
  },
  segmentCount: {
    fontSize: 11,
    fontWeight: "900"
  },
  segmentLabel: {
    fontSize: 11,
    fontWeight: "900"
  },
  segmentTab: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 4,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 4
  },
  weekdayGrid: {
    flexDirection: "row",
    marginBottom: 8
  },
  weekdayText: {
    fontSize: 11,
    fontWeight: "900",
    textAlign: "center",
    width: "14.285%"
  }
});
