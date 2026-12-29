import { useMemo } from "react";
import { Todo } from "../../types";
import { buildWeeks, groupTodosByDay, layoutWeekBars, startOfWeek } from "../../utils/calendarGrid";
import { parseIsoDate, startOfDay, toIsoDate } from "../../utils/todoDates";
import { openTodoCounts } from "../../utils/todoRange";

/** This week and next week with their todos, for the todo calendar on Heute. */
export function useTwoWeeks(todos: Todo[]) {
  const today = new Date();
  const todayKey = toIsoDate(today);
  // Keyed on the date, so the weeks are rebuilt once the day changes and not on every render.
  const weeks = useMemo(() => buildWeeks("twoWeeks", startOfWeek(parseIsoDate(todayKey) ?? new Date())), [todayKey]);
  const byDay = useMemo(() => groupTodosByDay(todos), [todos]);
  const layouts = useMemo(() => weeks.map((week) => layoutWeekBars(week, todos)), [todos, weeks]);
  const todayStart = startOfDay(today).getTime();

  return {
    byDay,
    counts: openTodoCounts(todos, today),
    isPast: (day: Date) => day.getTime() < todayStart,
    layouts,
    today,
    weeks
  };
}
