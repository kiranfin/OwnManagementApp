import { memo, useMemo } from "react";
import { View } from "react-native";
import { Todo, UniColor } from "../../types";
import { buildWeeks, CalendarMode, layoutWeekBars } from "../../utils/calendarGrid";
import { parseIsoDate, toIsoDate } from "../../utils/todoDates";
import { TODO_CHIP_SIZES, TodoWeekRow } from "./TodoWeekRow";

type TodoCalendarPageProps = {
  /** First day of the month, or Monday of the first week, of this page as "YYYY-MM-DD" (see `pageAnchorIso`). */
  anchorIso: string;
  byDay: Map<string, Todo[]>;
  /** Pages next to the shown one hold back their bars until the screen is settled, so the slide in does not stutter. */
  barsReady: boolean;
  /** Course colors by course id, for the chips of exams. */
  courseColors?: ReadonlyMap<string, UniColor>;
  mode: CalendarMode;
  onPickDay: (day: Date) => void;
  /** Only the shown page marks the selected day. */
  selectedDay: Date | null;
  today: Date;
  todos: Todo[];
};

/**
 * One page of the todo calendar: the weeks of a month or of two weeks. Memoized on its anchor string, so after a swipe the
 * page that slid in is not rendered again, only the new neighbour is built.
 */
export const TodoCalendarPage = memo(function TodoCalendarPage({ anchorIso, barsReady, byDay, courseColors, mode, onPickDay, selectedDay, today, todos }: TodoCalendarPageProps) {
  // The string always comes from toIsoDate, so it parses.
  const pageAnchor = useMemo(() => parseIsoDate(anchorIso) ?? new Date(), [anchorIso]);
  const weeks = useMemo(() => buildWeeks(mode, pageAnchor), [mode, pageAnchor]);
  const layouts = useMemo(() => weeks.map((week) => (barsReady ? layoutWeekBars(week, todos) : { bars: [], laneCount: 0 })), [barsReady, todos, weeks]);
  const month = pageAnchor.getMonth();
  const chip = mode === "month" ? TODO_CHIP_SIZES.compact : TODO_CHIP_SIZES.regular;

  return (
    <View className="flex-1">
      {weeks.map((week, weekIndex) => (
        <TodoWeekRow
          byDay={byDay}
          chip={chip}
          courseColors={courseColors}
          isDimmed={(day) => mode === "month" && day.getMonth() !== month}
          key={toIsoDate(week[0])}
          layout={layouts[weekIndex]}
          onPickDay={onPickDay}
          selectedDay={selectedDay}
          today={today}
          week={week}
        />
      ))}
    </View>
  );
});
