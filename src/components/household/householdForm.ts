import { HouseholdTask, RecurrenceType } from "../../types";
import { combineDateTime, toIsoDate } from "../../utils/todoDates";
import { ASSIGN_BOTH, assignmentFields, assignmentOf } from "./assignment";
import { defaultHouseholdIcon } from "./HouseholdIcon";

/** Form state of the routine sheet (create and edit). */
export type RoutineForm = {
  /** "Zuständig": both, abwechselnd or the id of one member (see `assignment.ts`). */
  assignment: string;
  icon: string;
  interval: string;
  recurrenceType: RecurrenceType;
  /** Shared with the household. Only used while the user is in one. */
  shared: boolean;
  /** "YYYY-MM-DD" of the first reminder, "" = next time the chosen clock time comes around. */
  startDate: string;
  time: string;
  title: string;
};

export const DEFAULT_ROUTINE_TIME = "08:00";

export const initialRoutineForm: RoutineForm = {
  assignment: ASSIGN_BOTH,
  icon: defaultHouseholdIcon,
  interval: "14",
  recurrenceType: "WEEKLY",
  // New entries are shared by default while in a household.
  shared: true,
  startDate: "",
  time: DEFAULT_ROUTINE_TIME,
  title: ""
};

export const recurrenceOptions: { interval?: string; key: string; label: string; value: RecurrenceType }[] = [
  { key: "daily", label: "Täglich", value: "DAILY" },
  { key: "weekly", label: "Woche", value: "WEEKLY" },
  { interval: "14", key: "biweekly", label: "2 Wochen", value: "CUSTOM_INTERVAL" },
  { key: "monthly", label: "Monat", value: "MONTHLY" },
  { key: "custom", label: "Eigen", value: "CUSTOM_INTERVAL" }
];

export const timePresets = ["08:00", "13:00", "18:00", "20:00"];

const BIWEEKLY_DAYS = 14;
const DEFAULT_CUSTOM_DAYS = "10";

/** Whether a recurrence chip is the selected one. 2 Wochen and Eigen share CUSTOM_INTERVAL. */
export function isRecurrenceActive(form: RoutineForm, key: string, value: RecurrenceType) {
  if (key === "biweekly") return form.recurrenceType === "CUSTOM_INTERVAL" && Number(form.interval) === BIWEEKLY_DAYS;
  if (key === "custom") return form.recurrenceType === "CUSTOM_INTERVAL" && Number(form.interval) !== BIWEEKLY_DAYS;
  return form.recurrenceType === value;
}

export function pickRecurrence(form: RoutineForm, option: (typeof recurrenceOptions)[number]): RoutineForm {
  const interval = option.key === "custom" && Number(form.interval) === BIWEEKLY_DAYS ? DEFAULT_CUSTOM_DAYS : (option.interval ?? form.interval);
  return { ...form, interval, recurrenceType: option.value };
}

export function normalizeTime(value: string) {
  const match = value.trim().match(/^(\d{1,2})(?::?(\d{0,2}))?$/);
  if (!match) return DEFAULT_ROUTINE_TIME;

  const hours = Math.max(0, Math.min(23, Number(match[1])));
  const minutes = Math.max(0, Math.min(59, Number(match[2] || 0)));
  return `${`${hours}`.padStart(2, "0")}:${`${minutes}`.padStart(2, "0")}`;
}

function localDateTimeWithOffset(date: Date) {
  const pad = (value: number) => `${value}`.padStart(2, "0");
  const timezoneOffset = -date.getTimezoneOffset();
  const sign = timezoneOffset >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(timezoneOffset);
  const offset = `${sign}${pad(Math.floor(absoluteOffset / 60))}:${pad(absoluteOffset % 60)}`;

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00${offset}`;
}

function nextAtTimeIso(time: string) {
  const [hours, minutes] = normalizeTime(time).split(":").map(Number);
  const next = new Date();
  next.setHours(hours, minutes, 0, 0);
  if (next <= new Date()) next.setDate(next.getDate() + 1);
  return localDateTimeWithOffset(next);
}

/** First due moment: the chosen day at the chosen time, or the next time that clock time comes around. */
export function firstDueIso(form: RoutineForm) {
  const chosen = form.startDate ? combineDateTime(form.startDate, normalizeTime(form.time)) : null;
  return chosen ? localDateTimeWithOffset(chosen) : nextAtTimeIso(form.time);
}

export function startOfNextMonth(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth() + 1, 1);
}

function timeFromDate(value: string | null) {
  if (!value) return DEFAULT_ROUTINE_TIME;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return DEFAULT_ROUTINE_TIME;
  return `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
}

/**
 * The assignment fields to send. Empty while the routine is private or there is nobody to choose between (`active`
 * false), so the backend keeps what it has. `holderId` starts Abwechselnd: the current assignee, else the user.
 */
export function assignmentBody(form: RoutineForm, active: boolean, holderId: string | undefined) {
  return active && form.shared ? assignmentFields(form.assignment, holderId) : {};
}

export function formFromTask(task: HouseholdTask): RoutineForm {
  const due = task.nextDueAt ? new Date(task.nextDueAt) : null;
  return {
    assignment: assignmentOf(task),
    icon: task.icon?.trim() || defaultHouseholdIcon,
    interval: `${task.interval ?? BIWEEKLY_DAYS}`,
    recurrenceType: task.recurrenceType,
    shared: task.shared,
    // Keeps the current due day, so editing a task does not pull its next date forward.
    startDate: due && !Number.isNaN(due.getTime()) ? toIsoDate(due) : "",
    time: timeFromDate(task.nextDueAt),
    title: task.title
  };
}
