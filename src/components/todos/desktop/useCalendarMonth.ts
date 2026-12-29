import { useMemo, useState } from "react";
import { Todo } from "../../../types";
import { buildWeeks, groupTodosByDay, layoutWeekBars, rangeTitle, shiftAnchor, startOfMonth } from "../../../utils/calendarGrid";

/** The month the calendar of the Windows app shows, with the todos of its weeks. */
export function useCalendarMonth(todos: Todo[]) {
  const [anchor, setAnchor] = useState(() => startOfMonth(new Date()));
  const weeks = useMemo(() => buildWeeks("month", anchor), [anchor]);
  const byDay = useMemo(() => groupTodosByDay(todos), [todos]);
  const layouts = useMemo(() => weeks.map((week) => layoutWeekBars(week, todos)), [todos, weeks]);

  return {
    anchor,
    byDay,
    layouts,
    move: (direction: -1 | 1) => setAnchor((current) => shiftAnchor("month", current, direction)),
    /** Turns to the month of `day`. */
    show: (day: Date) => setAnchor(startOfMonth(day)),
    title: rangeTitle("month", weeks, anchor),
    weeks
  };
}
