import { memo, useMemo } from "react";
import { View } from "react-native";
import { Todo } from "../../types";
import { buildWeeks, CalendarMode, layoutWeekBars, shiftAnchor } from "../../utils/calendarGrid";
import { toIsoDate } from "../../utils/todoDates";
import { TODO_CHIP_SIZES, TodoWeekRow } from "./TodoWeekRow";

type TodoCalendarPageProps = {
  /** First day of the month, or Monday of the first week, of the shown page. */
  anchor: Date;
  byDay: Map<string, Todo[]>;
  /** Pages next to the shown one hold back their bars until the screen is settled, so the slide in does not stutter. */
  barsReady: boolean;
  gridHeight: number;
  mode: CalendarMode;
  /** -1, 0 or 1: which page of the pager this is, counted from the shown one. */
  offset: number;
  onPickDay: (day: Date) => void;
  /** Only the shown page marks the selected day. */
  selectedDay: Date | null;
  today: Date;
  todos: Todo[];
};

/** One page of the todo calendar: the weeks of a month or of two weeks. Memoized, so a swipe only renders the pages that changed. */
export const TodoCalendarPage = memo(function TodoCalendarPage({ anchor, barsReady, byDay, gridHeight, mode, offset, onPickDay, selectedDay, today, todos }: TodoCalendarPageProps) {
  const pageAnchor = useMemo(() => (offset === 0 ? anchor : shiftAnchor(mode, anchor, offset < 0 ? -1 : 1)), [anchor, mode, offset]);
  const weeks = useMemo(() => buildWeeks(mode, pageAnchor), [mode, pageAnchor]);
  const layouts = useMemo(() => weeks.map((week) => (barsReady ? layoutWeekBars(week, todos) : { bars: [], laneCount: 0 })), [barsReady, todos, weeks]);
  const month = pageAnchor.getMonth();
  const chip = mode === "month" ? TODO_CHIP_SIZES.compact : TODO_CHIP_SIZES.regular;
  const rowHeight = gridHeight / weeks.length;

  return (
    <View className="flex-1">
      {weeks.map((week, weekIndex) => (
        <TodoWeekRow
          byDay={byDay}
          chip={chip}
          isDimmed={(day) => mode === "month" && day.getMonth() !== month}
          key={toIsoDate(week[0])}
          layout={layouts[weekIndex]}
          onPickDay={onPickDay}
          rowHeight={rowHeight}
          selectedDay={selectedDay}
          today={today}
          week={week}
        />
      ))}
    </View>
  );
});
