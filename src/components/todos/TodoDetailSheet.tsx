import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  GestureResponderEvent,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle
} from "react-native";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  GraduationCap,
  Trash2,
  X,
  Zap
} from "lucide-react-native";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { PriorityLane, Todo } from "../../types";

export type TodoDetailForm = {
  deadline: string;
  description: string;
  lane: PriorityLane;
  title: string;
};

function laneName(lane: PriorityLane) {
  if (lane === "MAIN") return "Haupt";
  if (lane === "SIDE") return "Side";
  return "Uni / Work";
}

function laneShortName(lane: PriorityLane) {
  if (lane === "UNI_WORK") return "Uni";
  return laneName(lane);
}

function laneColor(lane: PriorityLane, colors: AppColors) {
  if (lane === "MAIN") return colors.primary;
  if (lane === "SIDE") return colors.warning;
  return colors.success;
}

function laneIcon(lane: PriorityLane) {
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

function todoToForm(todo: Todo): TodoDetailForm {
  return {
    deadline: toDateInput(todo.deadline),
    description: todo.description ?? "",
    lane: todo.priorityLane,
    title: todo.title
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
                  <Text style={[styles.calendarDayText, { color: selected ? "#FFFFFF" : today ? accent : colors.text }]}>{day.date.getDate()}</Text>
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

function DateField({ accent, onChange, value }: { accent: string; onChange: (value: string) => void; value: string }) {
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

function SheetFrame({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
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
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function LanePicker({ colors, lane, onChange }: { colors: AppColors; lane: PriorityLane; onChange: (lane: PriorityLane) => void }) {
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

export function TodoDetailSheet({
  onClose,
  onDelete,
  onSave,
  onToggle,
  todo
}: {
  onClose: () => void;
  onDelete: (todo: Todo) => void;
  onSave: (todo: Todo, form: TodoDetailForm) => void;
  onToggle: (todo: Todo) => void;
  todo: Todo | null;
}) {
  const colors = useThemeColors();
  const [form, setForm] = useState<TodoDetailForm | null>(null);

  useEffect(() => {
    setForm(todo ? todoToForm(todo) : null);
  }, [todo]);

  if (!todo || !form) return null;

  const done = todo.status === "DONE";
  const accent = laneColor(form.lane, colors);
  const LaneIcon = laneIcon(form.lane);

  const closeAndSave = () => {
    if (form.title.trim()) onSave(todo, form);
    onClose();
  };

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

const styles = StyleSheet.create({
  animatedCheckBox: {
    alignItems: "center",
    borderWidth: 2,
    justifyContent: "center",
    marginTop: 0
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)"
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
  detailTopActions: {
    flexDirection: "row",
    gap: 8
  },
  detailTopRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16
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
  sheetLaneButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 42,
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
  sheetSection: {
    gap: 8
  },
  sheetSectionLabel: {
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase"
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
