import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Animated,
  GestureResponderEvent,
  Keyboard,
  Modal,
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
  Clock,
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
import { BottomSheet, BottomSheetScrollView } from "../../components/ui/BottomSheet";
import { StateView } from "../../components/ui/StateView";
import { useTodos } from "../../hooks/useTodos";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { PriorityLane, Todo } from "../../types";

type LaneFilter = "ALL" | PriorityLane;

type TodoForm = {
  description: string;
  endDate: string;
  endTime: string;
  lane: PriorityLane;
  startDate: string;
  startTime: string;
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

function scheduleColor(value: string | null, fallback: string, colors: AppColors) {
  const days = daysUntil(value);
  if (days === null) return fallback;
  if (days < 0) return colors.danger;
  if (days <= 1) return colors.warning;
  return fallback;
}

function formatScheduleDate(value: string | null) {
  const days = daysUntil(value);
  if (days === null) return "";
  if (days < 0) return `${Math.abs(days)}d überfällig`;
  if (days === 0) return "Heute";
  if (days === 1) return "Morgen";
  if (days <= 7) return `in ${days}d`;
  return new Date(value ?? "").toLocaleDateString("de-DE", { day: "numeric", month: "short" });
}

function formatClock(value: string) {
  return new Date(value).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

function formatTodoSchedule(todo: Todo) {
  if (!todo.startAt) return "";
  const startLabel = formatScheduleDate(todo.startAt);
  const startTime = formatClock(todo.startAt);
  if (!todo.endAt) return `${startLabel} ${startTime}`;
  const endTime = formatClock(todo.endAt);
  return `${startLabel} ${startTime}-${endTime}`;
}

function toDateInput(value: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

function toTimeInput(value: string | null, fallback: string) {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
}

function normalizeTime(value: string, fallback: string) {
  const match = value.trim().match(/^(\d{1,2})(?::?(\d{2}))?$/);
  if (!match) return fallback;
  const hours = Math.min(Number(match[1]), 23);
  const minutes = Math.min(Number(match[2] ?? "0"), 59);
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

function dateTimeToIso(dateValue: string, timeValue: string, fallbackTime: string) {
  if (!dateValue.trim()) return null;
  const [year, month, day] = dateValue.split("-").map(Number);
  if (!year || !month || !day) return null;
  const [hours, minutes] = normalizeTime(timeValue, fallbackTime).split(":").map(Number);
  return localDateTimeWithOffset(new Date(year, month - 1, day, hours, minutes, 0, 0));
}

function todoScheduleDate(todo: Todo) {
  return todo.startAt;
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
    description: todo.description ?? "",
    endDate: toDateInput(todo.endAt),
    endTime: toTimeInput(todo.endAt, "10:00"),
    lane: todo.priorityLane,
    startDate: toDateInput(todo.startAt),
    startTime: toTimeInput(todo.startAt, "09:00"),
    title: todo.title
  };
}

function emptyForm(lane: PriorityLane): TodoForm {
  return {
    description: "",
    endDate: "",
    endTime: "10:00",
    lane,
    startDate: "",
    startTime: "09:00",
    title: ""
  };
}

function DatePickerModal({
  accent,
  fallbackTime,
  onChange,
  onClose,
  onTimeChange,
  timeValue,
  value,
  visible
}: {
  accent: string;
  fallbackTime: string;
  onChange: (value: string) => void;
  onClose: () => void;
  onTimeChange: (value: string) => void;
  timeValue: string;
  value: string;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [visibleMonth, setVisibleMonth] = useState(() => parseDateInput(value));
  const todayIso = toIsoDate(new Date());
  const days = useMemo(() => buildCalendarDays(visibleMonth), [visibleMonth]);

  useEffect(() => {
    if (visible) setVisibleMonth(parseDateInput(value));
  }, [value, visible]);

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", (event) => {
      setKeyboardOffset(Math.min(event.endCoordinates.height * 0.35, 140));
    });
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => setKeyboardOffset(0));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.calendarModalRoot}>
        <Pressable onPress={onClose} style={styles.calendarBackdrop} />
        <View
          style={[
            styles.calendarCard,
            {
              backgroundColor: colors.card,
              transform: [{ translateY: -keyboardOffset }]
            }
          ]}
        >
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

          <View style={[styles.calendarTimeRow, { backgroundColor: colors.input }]}>
            <Clock color={value ? accent : colors.muted} size={16} />
            <View style={styles.dateFieldText}>
              <Text style={[styles.dateFieldLabel, { color: colors.muted }]}>Uhrzeit</Text>
              <TextInput
                keyboardType="numbers-and-punctuation"
                onBlur={() => onTimeChange(normalizeTime(timeValue, fallbackTime))}
                onChangeText={onTimeChange}
                placeholder="HH:MM"
                placeholderTextColor={colors.muted}
                style={[styles.timeInput, { color: timeValue ? colors.text : colors.muted }]}
                value={timeValue}
              />
            </View>
          </View>

          <View style={[styles.calendarFooter, { borderColor: colors.border }]}>
            <Pressable
              onPress={() => {
                onChange("");
              }}
              style={[styles.calendarFooterButton, { backgroundColor: colors.input }]}
            >
              <Text style={[styles.calendarFooterText, { color: colors.muted }]}>Entfernen</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onChange(todayIso);
              }}
              style={[styles.calendarFooterButton, { backgroundColor: `${accent}18` }]}
            >
              <Text style={[styles.calendarFooterText, { color: accent }]}>Heute</Text>
            </Pressable>
            <Pressable onPress={onClose} style={[styles.calendarFooterButton, { backgroundColor: accent }]}>
              <Text style={[styles.calendarFooterText, { color: "#FFFFFF" }]}>Fertig</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function DateTimeField({
  accent,
  fallbackTime,
  label,
  onDateChange,
  onTimeChange,
  timeValue,
  value
}: {
  accent: string;
  fallbackTime: string;
  label: string;
  onDateChange: (value: string) => void;
  onTimeChange: (value: string) => void;
  timeValue: string;
  value: string;
}) {
  const colors = useThemeColors();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const valueLabel = value ? `${formatScheduleDate(value)} ${normalizeTime(timeValue, fallbackTime)}` : "Datum und Uhrzeit waehlen";

  return (
    <>
      <Pressable onPress={() => setCalendarOpen(true)} style={[styles.dateField, { backgroundColor: colors.input }]}>
        <CalendarDays color={value ? accent : colors.muted} size={17} />
        <View style={styles.dateFieldText}>
          <Text style={[styles.dateFieldLabel, { color: colors.muted }]}>{label}</Text>
          <Text style={[styles.dateFieldValue, { color: value ? colors.text : colors.muted }]}>{valueLabel}</Text>
        </View>
        {value ? (
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              onDateChange("");
            }}
            style={[styles.dateClearButton, { backgroundColor: colors.card }]}
          >
            <X color={colors.muted} size={13} />
          </Pressable>
        ) : (
          <ChevronRight color={colors.muted} opacity={0.55} size={16} />
        )}
      </Pressable>
      <DatePickerModal
        accent={accent}
        fallbackTime={fallbackTime}
        onChange={onDateChange}
        onClose={() => setCalendarOpen(false)}
        onTimeChange={onTimeChange}
        timeValue={timeValue}
        value={value}
        visible={calendarOpen}
      />
    </>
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
    <BottomSheet onClose={closeAndSave}>
      <BottomSheetScrollView contentContainerStyle={styles.detailContent}>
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
            placeholder="Notizen hinzufügen..."
            placeholderTextColor={colors.muted}
            style={[styles.notesInput, { backgroundColor: colors.input, color: colors.text }]}
            textAlignVertical="top"
            value={form.description}
          />
        </View>

        <View style={styles.sheetSection}>
          <Text style={[styles.sheetSectionLabel, { color: colors.muted }]}>Planung</Text>
          <View style={styles.dateTimeGrid}>
            <DateTimeField
              accent={accent}
              fallbackTime="09:00"
              label="Start"
              onDateChange={(startDate) => setForm((current) => (current ? { ...current, startDate } : current))}
              onTimeChange={(startTime) => setForm((current) => (current ? { ...current, startTime } : current))}
              timeValue={form.startTime}
              value={form.startDate}
            />
            <DateTimeField
              accent={accent}
              fallbackTime="10:00"
              label="Ende"
              onDateChange={(endDate) => setForm((current) => (current ? { ...current, endDate } : current))}
              onTimeChange={(endTime) => setForm((current) => (current ? { ...current, endTime } : current))}
              timeValue={form.endTime}
              value={form.endDate}
            />
          </View>
        </View>

        <View style={styles.sheetSection}>
          <Text style={[styles.sheetSectionLabel, { color: colors.muted }]}>Prio Lane</Text>
          <LanePicker colors={colors} lane={form.lane} onChange={(lane) => setForm((current) => (current ? { ...current, lane } : current))} />
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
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
    <BottomSheet onClose={onClose} title="Todo hinzufügen">
      <BottomSheetScrollView contentContainerStyle={styles.addContent}>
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
          <View style={styles.dateTimeGrid}>
            <DateTimeField
              accent={accent}
              fallbackTime="09:00"
              label="Start"
              onDateChange={(startDate) => setForm((current) => ({ ...current, startDate }))}
              onTimeChange={(startTime) => setForm((current) => ({ ...current, startTime }))}
              timeValue={form.startTime}
              value={form.startDate}
            />
            <DateTimeField
              accent={accent}
              fallbackTime="10:00"
              label="Ende"
              onDateChange={(endDate) => setForm((current) => ({ ...current, endDate }))}
              onTimeChange={(endTime) => setForm((current) => ({ ...current, endTime }))}
              timeValue={form.endTime}
              value={form.endDate}
            />
          </View>
        </View>

        <Pressable onPress={submit} style={[styles.addSubmit, { backgroundColor: accent }]}>
          <Text style={styles.addSubmitText}>Hinzufügen</Text>
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

export function TodosScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const todos = useTodos();
  const queryClient = useQueryClient();
  const todosQueryKey = ["todos", userId] as const;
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
        description: form.description.trim() || undefined,
        endAt: dateTimeToIso(form.endDate, form.endTime, "10:00") ?? undefined,
        priorityLane: form.lane,
        startAt: dateTimeToIso(form.startDate, form.startTime, "09:00") ?? undefined,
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
        description: form.description.trim() || null,
        endAt: dateTimeToIso(form.endDate, form.endTime, "10:00"),
        priorityLane: form.lane,
        startAt: dateTimeToIso(form.startDate, form.startTime, "09:00"),
        title: form.title.trim()
      }),
    onError: (error) => Alert.alert("Todo konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: refresh
  });

  const toggleMutation = useMutation<Todo, Error, Todo, ToggleTodoContext>({
    mutationFn: (todo: Todo) => (todo.status === "DONE" ? todosApi.reopen(token, todo.id) : todosApi.complete(token, todo.id)),
    onError: (error, _todo, context) => {
      if (context?.previousTodos) {
        queryClient.setQueryData(todosQueryKey, context.previousTodos);
      }

      Alert.alert("Todo konnte nicht aktualisiert werden", error instanceof Error ? error.message : "Fehler");
    },
    onMutate: async (todo) => {
      await queryClient.cancelQueries({ queryKey: todosQueryKey });

      const previousTodos = queryClient.getQueryData<Todo[]>(todosQueryKey);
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

      queryClient.setQueryData<Todo[]>(todosQueryKey, (current) => current?.map(updateTodo) ?? current);
      setSelectedTodo((current) => (current?.id === todo.id ? updateTodo(current) : current));

      return { previousTodos };
    },
    onSettled: refresh
  });

  const deleteMutation = useMutation({
    mutationFn: (todo: Todo) => todosApi.remove(token, todo.id),
    onError: (error) => Alert.alert("Todo konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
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
          const aDate = todoScheduleDate(a);
          const bDate = todoScheduleDate(b);
          if (aDate && bDate) return new Date(aDate).getTime() - new Date(bDate).getTime();
          if (aDate) return -1;
          if (bDate) return 1;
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
              <Text style={[styles.emptyMeta, { color: colors.muted }]}>Tippe auf + um eins hinzuzufügen</Text>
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
              const scheduleDate = todoScheduleDate(todo);
              const dueColor = scheduleColor(scheduleDate, itemColor, colors);
              const scheduleLabel = formatTodoSchedule(todo);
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
                    {scheduleDate ? (
                      <View style={[styles.schedulePill, { backgroundColor: `${dueColor}18` }]}>
                        <Text style={[styles.scheduleText, { color: dueColor }]}>{scheduleLabel}</Text>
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
                        {todoScheduleDate(todo) ? (
                          <View style={[styles.completedSchedule, { backgroundColor: colors.input }]}>
                            <Text style={[styles.completedScheduleText, { color: colors.muted }]}>{formatTodoSchedule(todo)}</Text>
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
  completedSchedule: {
    borderRadius: 999,
    opacity: 0.65,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  completedScheduleText: {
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
  calendarTimeRow: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    minHeight: 50,
    paddingHorizontal: 12,
    paddingVertical: 8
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
  dateTimeGrid: {
    gap: 8
  },
  schedulePill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  scheduleText: {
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
  timeField: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 14,
    paddingVertical: 8
  },
  timeInput: {
    fontSize: 14,
    fontWeight: "900",
    includeFontPadding: false,
    minHeight: 24,
    padding: 0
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
