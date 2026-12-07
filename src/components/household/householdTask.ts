import { HouseholdTask } from "../../types";

const DAY_MS = 86_400_000;

export type DueKind = "overdue" | "due" | "upcoming" | "doneToday" | "open";

export type DueState = {
  kind: DueKind;
  label: string;
  /** Text tone of the label. */
  tone: "danger" | "accent" | "success" | "muted";
};

function startOfDay(value: Date | string) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function parseDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Whole days from today to the date. Negative = in the past. */
export function householdDaysUntil(date: string | null) {
  if (!date) return null;
  return Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / DAY_MS);
}

export function householdTimeLabel(nextDueAt: string | null) {
  const date = parseDate(nextDueAt);
  if (!date) return null;
  return `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
}

/** "Wöchentlich", "Alle 2 Wochen", "Alle 10 Tage". */
export function householdRecurrenceText(task: Pick<HouseholdTask, "interval" | "recurrenceType">) {
  if (task.recurrenceType === "DAILY") return "Täglich";
  if (task.recurrenceType === "WEEKLY") return "Wöchentlich";
  if (task.recurrenceType === "MONTHLY") return "Monatlich";
  if (task.interval === 14) return "Alle 2 Wochen";
  return `Alle ${task.interval ?? "?"} Tage`;
}

/** Where a task stands: overdue, due today, upcoming or done today (completed and scheduled ahead). */
export function householdDueState(task: HouseholdTask): DueState {
  const due = parseDate(task.nextDueAt);
  const days = householdDaysUntil(task.nextDueAt);
  if (!due || days === null) return { kind: "open", label: "Offen", tone: "muted" };

  if (days < 0) {
    const count = Math.abs(days);
    return { kind: "overdue", label: `${count} ${count === 1 ? "Tag" : "Tage"} drüber`, tone: "danger" };
  }
  if (due <= new Date() || days === 0) {
    const completed = task.lastCompletedAt ? startOfDay(task.lastCompletedAt).getTime() === startOfDay(new Date()).getTime() : false;
    if (completed && due > new Date()) return { kind: "doneToday", label: "Erledigt heute", tone: "success" };
    return { kind: "due", label: "Heute fällig", tone: "accent" };
  }

  const completedToday = task.lastCompletedAt ? startOfDay(task.lastCompletedAt).getTime() === startOfDay(new Date()).getTime() : false;
  if (completedToday) return { kind: "doneToday", label: "Erledigt heute", tone: "success" };
  return { kind: "upcoming", label: days === 1 ? "Morgen" : `in ${days} Tagen`, tone: "muted" };
}

export function isHouseholdDue(task: HouseholdTask) {
  const kind = householdDueState(task).kind;
  return kind === "overdue" || kind === "due";
}

export function sortHouseholdTasks(tasks: HouseholdTask[]) {
  return [...tasks].sort((a, b) => {
    const aDate = parseDate(a.nextDueAt);
    const bDate = parseDate(b.nextDueAt);
    if (!aDate) return 1;
    if (!bDate) return -1;
    return aDate.getTime() - bDate.getTime();
  });
}

/** "Mi, 9. Dez., 17:30" for the detail sheet. */
export function householdNextDueLabel(task: HouseholdTask) {
  const date = parseDate(task.nextDueAt);
  if (!date) return "Noch nicht geplant";
  const day = date.toLocaleDateString("de-DE", { day: "numeric", month: "long" });
  return `${day}, ${householdTimeLabel(task.nextDueAt)}`;
}
