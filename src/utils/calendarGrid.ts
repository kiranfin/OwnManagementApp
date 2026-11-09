import { Todo } from "../types";
import { addDays, startOfDay, toIsoDate } from "./todoDates";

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

export function rangeTitle(mode: CalendarMode, weeks: Date[][], anchor: Date) {
  if (mode === "month") return anchor.toLocaleDateString("de-DE", { month: "long", year: "numeric" });
  const first = weeks[0][0];
  const last = weeks[weeks.length - 1][6];
  const from = first.toLocaleDateString("de-DE", { day: "numeric", month: first.getMonth() === last.getMonth() ? undefined : "short" });
  const to = last.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
  return `${from.replace(/\.$/, "")}. – ${to.replace(/\.$/, "")}`;
}

/** Groups todos with a start date by local day ("YYYY-MM-DD"), sorted by start time. */
export function groupTodosByDay(todos: Todo[]) {
  const byDay = new Map<string, Todo[]>();
  for (const todo of todos) {
    if (!todo.startAt) continue;
    const key = toIsoDate(new Date(todo.startAt));
    const list = byDay.get(key);
    if (list) list.push(todo);
    else byDay.set(key, [todo]);
  }
  for (const list of byDay.values()) {
    list.sort((a, b) => new Date(a.startAt ?? 0).getTime() - new Date(b.startAt ?? 0).getTime());
  }
  return byDay;
}
