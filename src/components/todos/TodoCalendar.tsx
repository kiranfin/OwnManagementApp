import { useMemo, useState } from "react";
import { LayoutChangeEvent, Pressable, View } from "react-native";
import { CreateTodoInput } from "../../api/todos.api";
import { useTokens } from "../../theme/useTokens";
import { PriorityLane, Todo } from "../../types";
import { buildWeeks, CalendarMode, groupTodosByDay, layoutWeekBars, rangeTitle, shiftAnchor, startOfMonth, startOfWeek } from "../../utils/calendarGrid";
import { toIsoDate } from "../../utils/todoDates";
import { useTodoDayPopup } from "../../hooks/useTodoDayPopup";
import { Button } from "../ui/Button";
import { CalendarDays, ChevronLeft, ChevronRight } from "../ui/icons";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { TodoDayModal } from "./TodoDayModal";
import { TODO_CHIP_SIZES, TodoWeekdayLabels, TodoWeekRow } from "./TodoWeekRow";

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
  const popup = useTodoDayPopup(onOpen);
  const today = new Date();

  const weeks = useMemo(() => buildWeeks(mode, anchor), [anchor, mode]);
  const byDay = useMemo(() => groupTodosByDay(todos), [todos]);
  const layouts = useMemo(() => weeks.map((week) => layoutWeekBars(week, todos)), [todos, weeks]);
  const month = anchor.getMonth();
  const chip = mode === "month" ? TODO_CHIP_SIZES.compact : TODO_CHIP_SIZES.regular;
  const rowHeight = gridHeight / weeks.length;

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
    popup.openDay(day);
  };

  const onGridLayout = (event: LayoutChangeEvent) => setGridHeight(event.nativeEvent.layout.height);

  return (
    <View className="flex-1">
      <View className="flex-1 overflow-hidden rounded-md border border-line bg-surface">
        <View className="flex-row items-center justify-between gap-3 px-3 pt-3">
          <View className="w-56">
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

        <TodoWeekdayLabels />

        <View className="flex-1" onLayout={onGridLayout}>
          {weeks.map((week, weekIndex) => (
            <TodoWeekRow
              byDay={byDay}
              chip={chip}
              isDimmed={(day) => mode === "month" && day.getMonth() !== month}
              key={toIsoDate(week[0])}
              layout={layouts[weekIndex]}
              onPickDay={pickDay}
              rowHeight={rowHeight}
              selectedDay={popup.selectedDay}
              today={today}
              week={week}
            />
          ))}
        </View>
      </View>

      <TodoDayModal
        creating={creating}
        day={popup.day}
        defaultLane={defaultLane}
        onClose={popup.close}
        onCreate={onCreate}
        onDelete={onDelete}
        onDismiss={popup.flushPendingOpen}
        onMoveToTomorrow={onMoveToTomorrow}
        onOpen={popup.openTodo}
        onToggle={onToggle}
        todos={popup.day ? byDay.get(toIsoDate(popup.day)) ?? [] : []}
        visible={popup.open}
      />
    </View>
  );
}
