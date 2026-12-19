import { Todo } from "../types";
import { addDays, DAY_MS, parseIsoDate, startOfDay, toIsoDate } from "./todoDates";
import { firstDay, isMultiDay, lastDay, startForDay, todoDays } from "./todoRange";

export type CalendarMode = "twoWeeks" | "month";

export const WEEKDAY_LABELS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/** Monday of the week containing `value`. */
export function startOfWeek(value: Date | string) {
  const day = startOfDay(value);
  return addDays(day, -((day.getDay() + 6) % 7));
}

export function startOfMonth(value: Date | string) {
  const day = startOfDay(value);
  day.setDate(1);
  return day;
}

/** Weeks (rows of 7 days, Monday first) shown for the given mode and anchor day. */
export function buildWeeks(mode: CalendarMode, anchor: Date): Date[][] {
  const first = mode === "month" ? startOfWeek(startOfMonth(anchor)) : startOfWeek(anchor);
  const weekCount =
    mode === "month"
      ? Math.ceil((((startOfMonth(anchor).getDay() + 6) % 7) + daysInMonth(anchor)) / 7)
      : 2;

  return Array.from({ length: weekCount }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day)));
}

export function daysInMonth(value: Date) {
  return new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate();
}

/** Moves the anchor by one page: 2 weeks in the two-week view, 1 month in the month view. */
export function shiftAnchor(mode: CalendarMode, anchor: Date, direction: -1 | 1) {
  if (mode === "twoWeeks") return addDays(anchor, direction * 14);
  const next = startOfMonth(anchor);
  next.setMonth(next.getMonth() + direction);
  return next;
}

/**
 * The anchor of a pager page as "YYYY-MM-DD": the shown one (0) or the one before or after it. Pages are memoized on this
 * string, so a page that slides in keeps its render instead of building again.
 */
export function pageAnchorIso(mode: CalendarMode, anchor: Date, offset: -1 | 0 | 1) {
  return toIsoDate(offset === 0 ? anchor : shiftAnchor(mode, anchor, offset));
}

export function rangeTitle(mode: CalendarMode, weeks: Date[][], anchor: Date) {
  if (mode === "month") return anchor.toLocaleDateString("de-DE", { month: "long", year: "numeric" });
  const first = weeks[0][0];
  const last = weeks[weeks.length - 1][6];
  const from = first.toLocaleDateString("de-DE", { day: "numeric", month: first.getMonth() === last.getMonth() ? undefined : "short" });
  const to = last.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
  return `${from.replace(/\.$/, "")}. – ${to.replace(/\.$/, "")}`;
}

/** One continuous bar of a multi-day todo inside a single week row. Columns are 0 (Monday) to 6 (Sunday). */
export type WeekBar = {
  /** The todo started in an earlier week, so the bar runs into the left edge. */
  contLeft: boolean;
  /** The todo goes on in the next week, so the bar runs into the right edge. */
  contRight: boolean;
  endCol: number;
  /** Row of the bar below the day numbers, 0 = topmost. */
  lane: number;
  startCol: number;
  todo: Todo;
};

/**
 * Lays out the multi-day todos of one week as bars: every todo gets one bar over the days it covers,
 * and bars that overlap in time are stacked in separate lanes.
 */
export function layoutWeekBars(week: Date[], todos: Todo[]) {
  const weekStart = startOfDay(week[0]).getTime();
  const weekEnd = startOfDay(week[6]).getTime();
  const spans: Omit<WeekBar, "lane">[] = [];

  for (const todo of todos) {
    if (!isMultiDay(todo)) continue;
    const first = (firstDay(todo) as Date).getTime();
    const last = (lastDay(todo) as Date).getTime();
    if (last < weekStart || first > weekEnd) continue;

    spans.push({
      contLeft: first < weekStart,
      contRight: last > weekEnd,
      endCol: Math.round((Math.min(last, weekEnd) - weekStart) / DAY_MS),
      startCol: Math.round((Math.max(first, weekStart) - weekStart) / DAY_MS),
      todo
    });
  }

  // Earlier and longer bars first, so they get the upper lanes.
  spans.sort(
    (a, b) =>
      a.startCol - b.startCol ||
      b.endCol - b.startCol - (a.endCol - a.startCol) ||
      new Date(a.todo.startAt ?? 0).getTime() - new Date(b.todo.startAt ?? 0).getTime()
  );

  const laneEnds: number[] = [];
  const bars: WeekBar[] = spans.map((span) => {
    let lane = laneEnds.findIndex((end) => end < span.startCol);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = span.endCol;
    return { ...span, lane };
  });

  return { bars, laneCount: laneEnds.length };
}

/**
 * Groups todos with a start date by local day ("YYYY-MM-DD"), sorted by start time.
 * A todo over several days shows up on every day it covers, and sorts first on the days after its start.
 */
export function groupTodosByDay(todos: Todo[]) {
  const byDay = new Map<string, Todo[]>();
  for (const todo of todos) {
    for (const day of todoDays(todo)) {
      const key = toIsoDate(day);
      const list = byDay.get(key);
      if (list) list.push(todo);
      else byDay.set(key, [todo]);
    }
  }
  for (const [key, list] of byDay) {
    const day = parseIsoDate(key) as Date;
    list.sort((a, b) => startForDay(a, day).getTime() - startForDay(b, day).getTime());
  }
  return byDay;
}
