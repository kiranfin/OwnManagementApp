import { useMemo, useRef, useState } from "react";
import { LayoutChangeEvent, Platform, Pressable, View } from "react-native";
import { CreateTodoInput } from "../../api/todos.api";
import { useTokens } from "../../theme/useTokens";
import { PriorityLane, Todo } from "../../types";
import { buildWeeks, CalendarMode, groupTodosByDay, layoutWeekBars, rangeTitle, shiftAnchor, startOfMonth, startOfWeek, WEEKDAY_LABELS } from "../../utils/calendarGrid";
import { formatDayLabel, isSameDay, toIsoDate } from "../../utils/todoDates";
import { isMultiDay } from "../../utils/todoRange";
import { Button } from "../ui/Button";
import { CalendarDays, ChevronLeft, ChevronRight } from "../ui/icons";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { todoChipClasses } from "./lanes";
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

const MODES: { label: string; value: CalendarMode }[] = [
  { label: "2 Wochen", value: "twoWeeks" },
  { label: "Monat", value: "month" }
];

/** Chip sizes per mode; the month grid has much shorter rows, so its chips are more compact. */
const CHIP = {
  month: { font: 9, gap: 1, height: 14 },
  twoWeeks: { font: 10, gap: 2, height: 18 }
} as const;

const CELL_PADDING_TOP = 4;
const CELL_GAP = 3;
const BADGE_SIZE = 22;
const BAR_RADIUS = 4;

/**
 * Todo calendar, variant A: the grid fills the available height, every week row has the same fixed
 * height and entries that do not fit are cut off (no "+n"). Tapping a day opens the day popup.
 */
export function TodoCalendar({ creating, defaultLane, onCreate, onDelete, onMoveToTomorrow, onOpen, onToggle, todos }: TodoCalendarProps) {
  const tokens = useTokens();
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
  const layouts = useMemo(() => weeks.map((week) => layoutWeekBars(week, todos)), [todos, weeks]);
  const month = anchor.getMonth();
  const chip = CHIP[mode];
  const rowHeight = gridHeight / weeks.length;
  const barTop = CELL_PADDING_TOP + BADGE_SIZE + CELL_GAP;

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
    <View className="flex-1">
      <View className="flex-1 overflow-hidden rounded-md border border-line bg-surface">
        <View className="flex-row items-center justify-between gap-3 px-3 pt-3">
          <View className="w-44">
            <Segmented onChange={switchMode} options={MODES} value={mode} />
          </View>
          <Button icon={CalendarDays} onPress={goToToday} size="sm" variant="secondary">
            Heute
          </Button>
        </View>

        <View className="flex-row items-center justify-between px-2 py-0.5">
          <Pressable accessibilityLabel="Zurück" accessibilityRole="button" className="size-11 items-center justify-center" hitSlop={4} onPress={() => move(-1)}>
            <ChevronLeft color={tokens.inkMuted} size={20} />
          </Pressable>
          <Text variant="h5">{rangeTitle(mode, weeks, anchor)}</Text>
          <Pressable accessibilityLabel="Weiter" accessibilityRole="button" className="size-11 items-center justify-center" hitSlop={4} onPress={() => move(1)}>
            <ChevronRight color={tokens.inkMuted} size={20} />
          </Pressable>
        </View>

        <View className="flex-row pb-1.5">
          {WEEKDAY_LABELS.map((label, index) => (
            <Text className={`flex-1 text-center ${index === 5 ? "text-saturday" : index === 6 ? "text-sunday" : ""}`} key={label} tone="muted" variant="caption">
              {label}
            </Text>
          ))}
        </View>

        <View className="flex-1" onLayout={onGridLayout}>
          {weeks.map((week, weekIndex) => {
            const { bars, laneCount } = layouts[weekIndex];
            const singlesPerDay = week.map((day) => (byDay.get(toIsoDate(day)) ?? []).filter((todo) => !isMultiDay(todo)));

            return (
              <View className="flex-row overflow-hidden border-t border-line" key={toIsoDate(week[0])} style={{ height: rowHeight }}>
                {week.map((day, col) => {
                  const dayTodos = byDay.get(toIsoDate(day)) ?? [];
                  const isToday = isSameDay(day, today);
                  const isSelected = sheetOpen && sheetDay !== null && isSameDay(day, sheetDay);
                  const outside = mode === "month" && day.getMonth() !== month;
                  const weekendTone = col === 5 ? "text-saturday" : col === 6 ? "text-sunday" : "";

                  return (
                    <Pressable
                      accessibilityLabel={`${formatDayLabel(day)}, ${dayTodos.length} Todos`}
                      accessibilityRole="button"
                      className={`flex-1 items-center overflow-hidden px-0.5 active:bg-accent-soft ${isSelected ? "bg-accent-soft" : ""} ${outside ? "opacity-45" : ""}`}
                      key={toIsoDate(day)}
                      onPress={() => pickDay(day)}
                      style={{ gap: CELL_GAP, paddingTop: CELL_PADDING_TOP }}
                    >
                      <View className={`items-center justify-center rounded-full px-1 ${isToday ? "bg-accent" : ""}`} style={{ height: BADGE_SIZE, minWidth: BADGE_SIZE }}>
                        <Text className={isToday ? "text-on-accent" : weekendTone || (outside ? "text-ink-muted" : "text-ink")} tabular variant="labelS">
                          {day.getDate()}
                        </Text>
                      </View>

                      <View className="self-stretch" style={{ gap: chip.gap, paddingTop: laneCount * (chip.height + chip.gap) }}>
                        {singlesPerDay[col].map((todo) => {
                          const classes = todoChipClasses(todo);
                          const done = todo.status === "DONE";
                          return (
                            <View
                              className={`justify-center self-stretch rounded-[4px] border-l-2 px-[3px] ${classes.box} ${classes.edge} ${done ? "opacity-45" : ""}`}
                              key={todo.id}
                              style={{ height: chip.height }}
                            >
                              <Text className={`${classes.text} ${done ? "line-through" : ""}`} ellipsizeMode="tail" numberOfLines={1} style={{ fontSize: chip.font, lineHeight: chip.height - 2 }} variant="caption">
                                {todo.title}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </Pressable>
                  );
                })}

                {bars.map((bar) => {
                  const classes = todoChipClasses(bar.todo);
                  const done = bar.todo.status === "DONE";

                  return (
                    <View
                      key={bar.todo.id}
                      pointerEvents="none"
                      style={{
                        height: chip.height,
                        left: `${(bar.startCol / 7) * 100}%`,
                        paddingLeft: bar.contLeft ? 0 : 2,
                        paddingRight: bar.contRight ? 0 : 2,
                        position: "absolute",
                        top: barTop + bar.lane * (chip.height + chip.gap),
                        width: `${((bar.endCol - bar.startCol + 1) / 7) * 100}%`
                      }}
                    >
                      <View
                        className={`flex-1 justify-center px-1 ${classes.box} ${classes.edge} ${done ? "opacity-45" : ""}`}
                        style={{
                          borderBottomLeftRadius: bar.contLeft ? 0 : BAR_RADIUS,
                          borderBottomRightRadius: bar.contRight ? 0 : BAR_RADIUS,
                          borderLeftWidth: bar.contLeft ? 0 : 2,
                          borderTopLeftRadius: bar.contLeft ? 0 : BAR_RADIUS,
                          borderTopRightRadius: bar.contRight ? 0 : BAR_RADIUS
                        }}
                      >
                        <Text className={`${classes.text} ${done ? "line-through" : ""}`} ellipsizeMode="tail" numberOfLines={1} style={{ fontSize: chip.font, lineHeight: chip.height - 2 }} variant="caption">
                          {bar.todo.title}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            );
          })}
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
