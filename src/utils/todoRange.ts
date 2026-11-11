import { Todo } from "../types";
import { addDays, DAY_MS, formatClock, formatDayLabel, startOfDay } from "./todoDates";

/** Longest span (in days) that is expanded day by day, so a typo like year 2099 cannot freeze the calendar. */
const MAX_SPAN_DAYS = 120;

type Ranged = Pick<Todo, "endAt" | "startAt">;

/** First day of the todo (local midnight), or null without a start date. */
export function firstDay(todo: Ranged) {
  return todo.startAt ? startOfDay(todo.startAt) : null;
}

/**
 * Last day of the todo (local midnight). Without an end it is the first day.
 * An end at exactly 00:00 belongs to the day before (calendar apps store all-day ends that way).
 */
export function lastDay(todo: Ranged) {
  const first = firstDay(todo);
  if (!first || !todo.endAt) return first;

  const end = new Date(todo.endAt);
  if (Number.isNaN(end.getTime()) || end <= new Date(todo.startAt as string)) return first;

  const endDay = startOfDay(end);
  const exclusiveMidnight = end.getTime() === endDay.getTime();
  const last = exclusiveMidnight ? addDays(endDay, -1) : endDay;
  return last < first ? first : last;
}

export function isMultiDay(todo: Ranged) {
  const first = firstDay(todo);
  const last = lastDay(todo);
  return Boolean(first && last && last.getTime() > first.getTime());
}

/** True if the todo covers the given day (single day todos: only their start day). */
export function coversDay(todo: Ranged, day: Date) {
  const first = firstDay(todo);
  const last = lastDay(todo);
  if (!first || !last) return false;
  const value = startOfDay(day).getTime();
  return first.getTime() <= value && value <= last.getTime();
}

/** All days the todo covers, capped at MAX_SPAN_DAYS. */
export function todoDays(todo: Ranged) {
  const first = firstDay(todo);
  const last = lastDay(todo);
  if (!first || !last) return [];

  const count = Math.min(Math.round((last.getTime() - first.getTime()) / DAY_MS) + 1, MAX_SPAN_DAYS);
  return Array.from({ length: count }, (_, index) => addDays(first, index));
}

/** Open todo whose whole span lies before today. */
export function isOverdue(todo: Ranged, now = new Date()) {
  const last = lastDay(todo);
  return Boolean(last && last < startOfDay(now));
}

/**
 * The moment used to sort and group a todo for the given day: a multi-day todo that already started
 * counts from the start of that day, so it sits at the top of "Heute" and never turns up as overdue.
 */
export function startForDay(todo: Ranged, day: Date) {
  const first = firstDay(todo);
  if (!first || !todo.startAt) return new Date(0);
  const value = startOfDay(day);
  return value > first ? value : new Date(todo.startAt);
}

/** "Tag 2/3" position of a day inside the todo, e.g. { index: 2, total: 3 }. */
export function dayPosition(todo: Ranged, day: Date) {
  const first = firstDay(todo);
  const last = lastDay(todo);
  if (!first || !last) return null;
  const total = Math.round((last.getTime() - first.getTime()) / DAY_MS) + 1;
  const index = Math.round((startOfDay(day).getTime() - first.getTime()) / DAY_MS) + 1;
  return { index, total };
}

/** "Sa, 7. Nov – Mo, 9. Nov" for multi-day todos, null otherwise. */
export function formatDayRange(todo: Ranged) {
  const first = firstDay(todo);
  const last = lastDay(todo);
  if (!first || !last || last.getTime() === first.getTime()) return null;
  return `${formatDayLabel(first)} – ${formatDayLabel(last)}`;
}

/** Full range including clock times, e.g. "Sa, 7. Nov, 09:00 – Mo, 9. Nov, 18:00". All-day ranges have no times. */
export function formatRangeWithTimes(todo: Ranged & { allDay?: boolean }) {
  if (!todo.startAt) return "";
  if (todo.allDay) return formatDayRange(todo) ?? formatDayLabel(todo.startAt);
  if (!isMultiDay(todo) || !todo.endAt) {
    const start = formatClock(todo.startAt);
    return `${formatDayLabel(todo.startAt)}, ${todo.endAt ? `${start} – ${formatClock(todo.endAt)}` : start}`;
  }
  return `${formatDayLabel(todo.startAt)}, ${formatClock(todo.startAt)} – ${formatDayLabel(todo.endAt)}, ${formatClock(todo.endAt)}`;
}
