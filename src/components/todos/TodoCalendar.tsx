import { useMemo, useRef, useState } from "react";
import { LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { CalendarDays, ChevronLeft, ChevronRight } from "../ui/icons";
import { useThemeColors, useThemeStore } from "../../store/theme.store";
import { CreateTodoInput } from "../../api/todos.api";
import { PriorityLane, Todo } from "../../types";
import { buildWeeks, CalendarMode, groupTodosByDay, rangeTitle, shiftAnchor, startOfMonth, startOfWeek, WEEKDAY_LABELS } from "../../utils/calendarGrid";
import { formatDayLabel, isSameDay, toIsoDate } from "../../utils/todoDates";
import { laneColor, laneTextColor } from "./lanes";
import { TodoDayModal } from "./TodoDayModal";

type TodoCalendarProps = {
  creating: boolean;
  /** Lane for todos added from the day popup. */
  defaultLane: PriorityLane;
  onCreate: (input: CreateTodoInput, onSuccess: () => void) => void;
  onDelete: (todo: Todo) => void;
  onMoveToTomorrow: (todo: Todo) => void;
  onOpen: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  /** Already filtered by lane / search. Todos without a start date are not shown. */
  todos: Todo[];
};

const MODES: { key: CalendarMode; label: string }[] = [
  { key: "twoWeeks", label: "2 Wochen" },
  { key: "month", label: "Monat" }
];

/** Chip sizes per mode; the month grid has much shorter rows, so its chips are more compact. */
const CHIP = {
  month: { font: 9, gap: 1, height: 14 },
  twoWeeks: { font: 10, gap: 2, height: 18 }
} as const;

const CELL_PADDING_TOP = 4;
const CELL_PADDING_BOTTOM = 4;
const CELL_GAP = 3;
const BADGE_SIZE = 22;

/** How many chip slots fit below the day number in a row of the given height (at least one). */
function chipSlots(rowHeight: number, mode: CalendarMode) {
  const { gap, height } = CHIP[mode];
  const available = rowHeight - CELL_PADDING_TOP - CELL_PADDING_BOTTOM - BADGE_SIZE - CELL_GAP;
  return Math.max(1, Math.floor((available + gap) / (height + gap)));
}

export function TodoCalendar({ creating, defaultLane, onCreate, onDelete, onMoveToTomorrow, onOpen, onToggle, todos }: TodoCalendarProps) {
  const colors = useThemeColors();
  const themeMode = useThemeStore((state) => state.mode);
  const [mode, setMode] = useState<CalendarMode>("month");
  const [anchor, setAnchor] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => new Date());
  const [gridHeight, setGridHeight] = useState(0);
  const [sheetDay, setSheetDay] = useState<Date | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const pendingOpen = useRef<Todo | null>(null);
  const today = new Date();

  const weeks = useMemo(() => buildWeeks(mode, anchor), [anchor, mode]);
  const byDay = useMemo(() => groupTodosByDay(todos), [todos]);
  const month = anchor.getMonth();
  const chip = CHIP[mode];
  const slots = gridHeight ? chipSlots(gridHeight / weeks.length, mode) : 1;

  const switchMode = (next: CalendarMode) => {
    if (next === mode) return;
    setMode(next);
    setAnchor(next === "month" ? startOfMonth(selected) : startOfWeek(selected));
  };

  const goToToday = () => {
    const now = new Date();
    setSelected(now);
    setAnchor(mode === "month" ? startOfMonth(now) : startOfWeek(now));
  };

  const move = (direction: -1 | 1) => setAnchor((current) => shiftAnchor(mode, current, direction));

  const pickDay = (day: Date) => {
    setSelected(day);
    // Tapping a grayed-out day of the neighbouring month jumps to that month.
    if (mode === "month" && day.getMonth() !== month) setAnchor(startOfMonth(day));
    setSheetDay(day);
    setSheetOpen(true);
  };

  const flushPendingOpen = () => {
    const todo = pendingOpen.current;
    pendingOpen.current = null;
    if (todo) onOpen(todo);
  };

  // The detail sheet is its own modal. iOS can't present it while the day popup is still animating out,
  // so there we wait for onDismiss; other platforms can swap right away.
  const openFromSheet = (todo: Todo) => {
    pendingOpen.current = todo;
    setSheetOpen(false);
    if (Platform.OS !== "ios") flushPendingOpen();
  };

  const onGridLayout = (event: LayoutChangeEvent) => setGridHeight(event.nativeEvent.layout.height);

  return (
    <View style={styles.root}>
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.toolbar}>
          <View style={[styles.segment, { backgroundColor: colors.input }]}>
            {MODES.map((item) => {
              const active = mode === item.key;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  key={item.key}
                  onPress={() => switchMode(item.key)}
                  style={[styles.segmentOption, active && { backgroundColor: colors.card }]}
                >
                  <Text style={[styles.segmentText, { color: active ? colors.text : colors.muted }]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            accessibilityLabel="Zu heute springen"
            accessibilityRole="button"
            onPress={goToToday}
            style={[styles.todayButton, { backgroundColor: colors.input }]}
          >
            <CalendarDays color={colors.muted} size={15} />
            <Text style={[styles.todayText, { color: colors.textSoft }]}>Heute</Text>
          </Pressable>
        </View>

        <View style={styles.nav}>
          <Pressable accessibilityLabel="Zurück" accessibilityRole="button" hitSlop={8} onPress={() => move(-1)} style={styles.navButton}>
            <ChevronLeft color={colors.muted} size={20} />
          </Pressable>
          <Text style={[styles.navTitle, { color: colors.text }]}>{rangeTitle(mode, weeks, anchor)}</Text>
          <Pressable accessibilityLabel="Weiter" accessibilityRole="button" hitSlop={8} onPress={() => move(1)} style={styles.navButton}>
            <ChevronRight color={colors.muted} size={20} />
          </Pressable>
        </View>

        <View style={styles.weekdays}>
          {WEEKDAY_LABELS.map((label) => (
            <Text key={label} style={[styles.weekday, { color: colors.muted }]}>
              {label}
            </Text>
          ))}
        </View>

        <View onLayout={onGridLayout} style={styles.grid}>
          {weeks.map((week) => (
            <View key={toIsoDate(week[0])} style={[styles.week, { borderTopColor: colors.border }]}>
              {week.map((day) => {
                const dayTodos = byDay.get(toIsoDate(day)) ?? [];
                const isToday = isSameDay(day, today);
                const isSelected = sheetOpen && sheetDay !== null && isSameDay(day, sheetDay);
                const outside = mode === "month" && day.getMonth() !== month;
                // If not everything fits, the last slot becomes the "+n" counter.
                const shown = dayTodos.length > slots ? dayTodos.slice(0, slots - 1) : dayTodos;
                const hidden = dayTodos.length - shown.length;

                return (
                  <Pressable
                    accessibilityLabel={`${formatDayLabel(day)}, ${dayTodos.length} Todos`}
                    accessibilityRole="button"
                    key={toIsoDate(day)}
                    onPress={() => pickDay(day)}
                    style={({ pressed }) => [
                      styles.cell,
                      (pressed || isSelected) && { backgroundColor: colors.accentSoft },
                      outside && styles.outside
                    ]}
                  >
                    <View style={[styles.dayBadge, isToday && { backgroundColor: colors.primary }]}>
                      <Text style={[styles.dayNumber, { color: isToday ? "#FFFFFF" : outside ? colors.muted : colors.text }]}>
                        {day.getDate()}
                      </Text>
                    </View>

                    <View style={[styles.chips, { gap: chip.gap }]}>
                      {shown.map((todo) => {
                        const color = laneColor(todo.priorityLane, colors);
                        return (
                          <View
                            key={todo.id}
                            style={[
                              styles.chip,
                              { backgroundColor: `${color}26`, borderLeftColor: color, height: chip.height },
                              todo.status === "DONE" && styles.done
                            ]}
                          >
                            <Text
                              ellipsizeMode="tail"
                              numberOfLines={1}
                              style={[
                                styles.chipText,
                                { color: laneTextColor(todo.priorityLane, colors, themeMode), fontSize: chip.font },
                                todo.status === "DONE" && styles.struck
                              ]}
                            >
                              {todo.title}
                            </Text>
                          </View>
                        );
                      })}
                      {hidden > 0 ? (
                        <View style={[styles.more, { backgroundColor: colors.input, height: chip.height }]}>
                          <Text style={[styles.moreText, { color: colors.textSoft, fontSize: chip.font }]}>{`+${hidden}`}</Text>
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <TodoDayModal
        creating={creating}
        day={sheetDay}
        defaultLane={defaultLane}
        onClose={() => setSheetOpen(false)}
        onCreate={onCreate}
        onDelete={onDelete}
        onDismiss={flushPendingOpen}
        onMoveToTomorrow={onMoveToTomorrow}
        onOpen={openFromSheet}
        onToggle={onToggle}
        todos={sheetDay ? byDay.get(toIsoDate(sheetDay)) ?? [] : []}
        visible={sheetOpen}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    elevation: 1,
    flex: 1,
    overflow: "hidden",
    shadowColor: "#151724",
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.04,
    shadowRadius: 2
  },
  cell: {
    alignItems: "center",
    flex: 1,
    gap: CELL_GAP,
    overflow: "hidden",
    paddingBottom: CELL_PADDING_BOTTOM,
    paddingHorizontal: 2,
    paddingTop: CELL_PADDING_TOP
  },
  chip: {
    alignSelf: "stretch",
    borderLeftWidth: 2,
    borderRadius: 4,
    justifyContent: "center",
    paddingHorizontal: 3
  },
  chips: {
    alignSelf: "stretch"
  },
  chipText: {
    fontWeight: "700"
  },
  dayBadge: {
    alignItems: "center",
    borderRadius: BADGE_SIZE / 2,
    height: BADGE_SIZE,
    justifyContent: "center",
    minWidth: BADGE_SIZE,
    paddingHorizontal: 4
  },
  dayNumber: {
    fontSize: 13,
    fontWeight: "700"
  },
  done: {
    opacity: 0.45
  },
  grid: {
    flex: 1
  },
  more: {
    alignItems: "center",
    alignSelf: "stretch",
    borderRadius: 4,
    justifyContent: "center"
  },
  moreText: {
    fontWeight: "800"
  },
  nav: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  navButton: {
    alignItems: "center",
    height: 36,
    justifyContent: "center",
    width: 36
  },
  navTitle: {
    fontSize: 16,
    fontWeight: "800"
  },
  outside: {
    opacity: 0.45
  },
  root: {
    flex: 1,
    // Keeps the last week row clear of the floating "Neues Todo" bar.
    paddingBottom: 68
  },
  segment: {
    borderRadius: 10,
    flexDirection: "row",
    padding: 3
  },
  segmentOption: {
    alignItems: "center",
    borderRadius: 8,
    height: 28,
    justifyContent: "center",
    paddingHorizontal: 12
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "700"
  },
  struck: {
    textDecorationLine: "line-through"
  },
  todayButton: {
    alignItems: "center",
    borderRadius: 10,
    flexDirection: "row",
    gap: 6,
    height: 34,
    paddingHorizontal: 12
  },
  todayText: {
    fontSize: 13,
    fontWeight: "700"
  },
  toolbar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: 12
  },
  week: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flex: 1,
    flexDirection: "row"
  },
  weekday: {
    flex: 1,
    fontSize: 11,
    fontWeight: "700",
    paddingBottom: 6,
    textAlign: "center"
  },
  weekdays: {
    flexDirection: "row",
    paddingTop: 4
  }
});
