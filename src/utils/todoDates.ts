import { Todo } from "../types";

export const DAY_MS = 86_400_000;

export function startOfDay(value: Date | string) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function isSameDay(a: Date | string, b: Date | string) {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

/** Days from today (0 = today, 1 = tomorrow, -1 = yesterday). */
export function dayDiff(value: Date | string, now = new Date()) {
  return Math.round((startOfDay(value).getTime() - startOfDay(now).getTime()) / DAY_MS);
}

export function formatClock(value: Date | string) {
  return new Date(value).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

export function formatWeekday(value: Date | string) {
  return new Date(value).toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "");
}

export function formatShortDate(value: Date | string) {
  return new Date(value).toLocaleDateString("de-DE", { day: "numeric", month: "short" }).replace(/\.$/, "");
}

/** "Sa, 7. Nov" */
export function formatDayLabel(value: Date | string) {
  return `${formatWeekday(value)}, ${formatShortDate(value)}`;
}

/** "YYYY-MM-DD" in local time. */
export function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseIsoDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

export function toTimeInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
}

/** Accepts "9", "930", "9:30", "09:30" → "09:30"; anything else → fallback. */
export function normalizeTime(value: string, fallback: string) {
  const match = value.trim().match(/^(\d{1,2})(?::?(\d{2}))?$/);
  if (!match) return fallback;
  const hours = Math.min(Number(match[1]), 23);
  const minutes = Math.min(Number(match[2] ?? "0"), 59);
  return `${`${hours}`.padStart(2, "0")}:${`${minutes}`.padStart(2, "0")}`;
}

/** Local wall-clock time serialized with the device's UTC offset, e.g. 2026-11-09T10:00:00+01:00. */
export function localDateTimeWithOffset(date: Date) {
  const timezoneOffset = -date.getTimezoneOffset();
  const sign = timezoneOffset >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(timezoneOffset);
  const offsetHours = `${Math.floor(absoluteOffset / 60)}`.padStart(2, "0");
  const offsetMinutes = `${absoluteOffset % 60}`.padStart(2, "0");
  return `${toIsoDate(date)}T${toTimeInput(date.toISOString())}:00${sign}${offsetHours}:${offsetMinutes}`;
}

export function combineDateTime(dateValue: string, timeValue: string) {
  const date = parseIsoDate(dateValue);
  if (!date) return null;
  const [hours, minutes] = normalizeTime(timeValue, "09:00").split(":").map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function dateTimeToIso(dateValue: string, timeValue: string) {
  const date = combineDateTime(dateValue, timeValue);
  return date ? localDateTimeWithOffset(date) : null;
}

/** Next Saturday (today if it already is Saturday or Sunday). */
export function upcomingWeekend(now = new Date()) {
  const day = now.getDay();
  if (day === 6 || day === 0) return startOfDay(now);
  return addDays(startOfDay(now), 6 - day);
}

/** New start/end for "move to tomorrow": keeps the time of day, untimed todos get 09:00. */
export function shiftTodoToTomorrow(todo: Todo, now = new Date()) {
  const tomorrow = addDays(startOfDay(now), 1);
  const start = todo.startAt ? new Date(todo.startAt) : null;
  const nextStart = new Date(tomorrow);
  nextStart.setHours(start ? start.getHours() : 9, start ? start.getMinutes() : 0, 0, 0);

  let nextEnd: Date | null = null;
  if (todo.endAt && start) {
    nextEnd = new Date(nextStart.getTime() + (new Date(todo.endAt).getTime() - start.getTime()));
  }

  let nextReminder: Date | null = null;
  if (todo.reminderAt && start) {
    nextReminder = new Date(nextStart.getTime() - (start.getTime() - new Date(todo.reminderAt).getTime()));
  }

  return {
    endAt: nextEnd ? localDateTimeWithOffset(nextEnd) : null,
    reminderAt: nextReminder ? localDateTimeWithOffset(nextReminder) : null,
    startAt: localDateTimeWithOffset(nextStart)
  };
}
