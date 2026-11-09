import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react-native";
import { useThemeColors, useThemeStore } from "../../store/theme.store";
import { Todo } from "../../types";
import { buildWeeks, CalendarMode, groupTodosByDay, rangeTitle, shiftAnchor, startOfMonth, startOfWeek, WEEKDAY_LABELS } from "../../utils/calendarGrid";
import { formatClock, formatDayLabel, isSameDay, toIsoDate } from "../../utils/todoDates";
import { laneColor, laneName, laneTextColor } from "./lanes";
import { SwipeableTodoRow } from "./SwipeableTodoRow";
import { TodoCheck } from "./TodoCheck";

type TodoCalendarProps = {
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

const MAX_CHIPS = 3;
const MAX_DOTS = 3;

export function TodoCalendar({ onDelete, onMoveToTomorrow, onOpen, onToggle, todos }: TodoCalendarProps) {
  const colors = useThemeColors();
  const themeMode = useThemeStore((state) => state.mode);
  const [mode, setMode] = useState<CalendarMode>("twoWeeks");
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const [selected, setSelected] = useState(() => new Date());
  const today = new Date();

  const weeks = useMemo(() => buildWeeks(mode, anchor), [anchor, mode]);
  const byDay = useMemo(() => groupTodosByDay(todos), [todos]);
  const selectedTodos = byDay.get(toIsoDate(selected)) ?? [];
  const month = anchor.getMonth();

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
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={styles.scroll}>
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

        {weeks.map((week) => (
          <View key={toIsoDate(week[0])} style={[styles.week, { borderTopColor: colors.border }]}>
            {week.map((day) => {
              const dayTodos = byDay.get(toIsoDate(day)) ?? [];
              const isToday = isSameDay(day, today);
              const isSelected = isSameDay(day, selected);
              const outside = mode === "month" && day.getMonth() !== month;

              return (
                <Pressable
                  accessibilityLabel={`${formatDayLabel(day)}, ${dayTodos.length} Todos`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  key={toIsoDate(day)}
                  onPress={() => pickDay(day)}
                  style={[
                    styles.cell,
                    mode === "twoWeeks" ? styles.cellTall : styles.cellShort,
                    isSelected && { backgroundColor: colors.accentSoft }
                  ]}
                >
                  <View style={[styles.dayBadge, isToday && { backgroundColor: colors.primary }]}>
                    <Text
                      style={[
                        styles.dayNumber,
                        { color: isToday ? "#FFFFFF" : outside ? colors.muted : colors.text },
                        outside && styles.outside
                      ]}
                    >
                      {day.getDate()}
                    </Text>
                  </View>

                  {mode === "twoWeeks" ? (
                    <View style={styles.chips}>
                      {dayTodos.slice(0, MAX_CHIPS).map((todo) => {
                        const color = laneColor(todo.priorityLane, colors);
                        return (
                          <View
                            key={todo.id}
                            style={[styles.chip, { backgroundColor: `${color}26`, borderLeftColor: color }, todo.status === "DONE" && styles.done]}
                          >
                            <Text
                              ellipsizeMode="tail"
                              numberOfLines={1}
                              style={[styles.chipText, { color: laneTextColor(todo.priorityLane, colors, themeMode) }]}
                            >
                              {todo.title}
                            </Text>
                          </View>
                        );
                      })}
                      {dayTodos.length > MAX_CHIPS ? (
                        <Text style={[styles.more, { color: colors.muted }]}>{`+${dayTodos.length - MAX_CHIPS}`}</Text>
                      ) : null}
                    </View>
                  ) : (
                    <View style={styles.dots}>
                      {dayTodos.slice(0, MAX_DOTS).map((todo) => (
                        <View
                          key={todo.id}
                          style={[styles.dot, { backgroundColor: laneColor(todo.priorityLane, colors) }, todo.status === "DONE" && styles.done]}
                        />
                      ))}
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.dayHeader}>
        <Text style={[styles.dayTitle, { color: colors.text }]}>
          {isSameDay(selected, today) ? "Heute" : formatDayLabel(selected)}
          {isSameDay(selected, today) ? <Text style={[styles.daySub, { color: colors.muted }]}>{`  ${formatDayLabel(selected)}`}</Text> : null}
        </Text>
        <Text style={[styles.daySub, { color: colors.muted }]}>{selectedTodos.length}</Text>
      </View>

      {selectedTodos.length === 0 ? (
        <Text style={[styles.emptyDay, { color: colors.muted }]}>Keine Todos an diesem Tag.</Text>
      ) : (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {selectedTodos.map((todo, index) => {
            const done = todo.status === "DONE";
            const color = laneColor(todo.priorityLane, colors);
            const time = todo.endAt ? `${formatClock(todo.startAt ?? "")} – ${formatClock(todo.endAt)}` : formatClock(todo.startAt ?? "");

            return (
              <View key={todo.id} style={index > 0 ? [styles.rowDivider, { borderTopColor: colors.border }] : null}>
                <SwipeableTodoRow
                  onComplete={() => onToggle(todo)}
                  onDelete={() => onDelete(todo)}
                  onTomorrow={done ? undefined : () => onMoveToTomorrow(todo)}
                  reopen={done}
                >
                  <Pressable onPress={() => onOpen(todo)} style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.input : colors.card }]}>
                    <TodoCheck checked={done} color={color} onToggle={() => onToggle(todo)} />
                    <View style={styles.rowBody}>
                      <Text
                        numberOfLines={1}
                        style={[styles.rowTitle, { color: done ? colors.muted : colors.text }, done && styles.struck]}
                      >
                        {todo.title}
                      </Text>
                      <View style={styles.meta}>
                        <Text style={[styles.metaText, { color: colors.muted }]}>{time}</Text>
                        <View style={[styles.metaDot, { backgroundColor: color }]} />
                        <Text style={[styles.metaText, { color: laneTextColor(todo.priorityLane, colors, themeMode) }]}>{laneName(todo.priorityLane)}</Text>
                      </View>
                    </View>
                  </Pressable>
                </SwipeableTodoRow>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bottomSpacer: {
    height: 110
  },
  card: {
    borderRadius: 20,
    elevation: 1,
    overflow: "hidden",
    shadowColor: "#151724",
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.04,
    shadowRadius: 2
  },
  cell: {
    alignItems: "center",
    flex: 1,
    gap: 3,
    paddingHorizontal: 2,
    paddingTop: 4
  },
  cellShort: {
    height: 54
  },
  cellTall: {
    height: 104
  },
  chip: {
    alignSelf: "stretch",
    borderLeftWidth: 2,
    borderRadius: 4,
    height: 16,
    justifyContent: "center",
    paddingHorizontal: 3
  },
  chips: {
    alignSelf: "stretch",
    gap: 2
  },
  chipText: {
    fontSize: 9.5,
    fontWeight: "700"
  },
  content: {
    gap: 8,
    paddingTop: 2
  },
  dayBadge: {
    alignItems: "center",
    borderRadius: 11,
    height: 22,
    justifyContent: "center",
    minWidth: 22,
    paddingHorizontal: 4
  },
  dayHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    paddingTop: 8
  },
  dayNumber: {
    fontSize: 13,
    fontWeight: "700"
  },
  dayTitle: {
    fontSize: 15,
    fontWeight: "800"
  },
  daySub: {
    fontSize: 13,
    fontWeight: "600"
  },
  done: {
    opacity: 0.4
  },
  dot: {
    borderRadius: 3,
    height: 6,
    width: 6
  },
  dots: {
    flexDirection: "row",
    gap: 3,
    height: 6
  },
  emptyDay: {
    fontSize: 14,
    fontWeight: "500",
    paddingHorizontal: 4,
    paddingVertical: 12
  },
  meta: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  metaDot: {
    borderRadius: 3,
    height: 6,
    width: 6
  },
  metaText: {
    fontSize: 12,
    fontWeight: "600"
  },
  more: {
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center"
  },
  nav: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 4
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
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    minHeight: 60,
    paddingHorizontal: 16
  },
  rowBody: {
    flex: 1,
    gap: 4,
    minWidth: 0,
    paddingVertical: 10
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "600"
  },
  scroll: {
    flex: 1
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
