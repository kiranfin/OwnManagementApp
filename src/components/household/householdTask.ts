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
export function householdDaysUntil(date: string | null, now: Date = new Date()) {
  if (!date) return null;
  return Math.round((startOfDay(date).getTime() - startOfDay(now).getTime()) / DAY_MS);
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
export function householdDueState(task: HouseholdTask, now: Date = new Date()): DueState {
  const due = parseDate(task.nextDueAt);
  const days = householdDaysUntil(task.nextDueAt, now);
  if (!due || days === null) return { kind: "open", label: "Offen", tone: "muted" };

  if (days < 0) {
    const count = Math.abs(days);
    return { kind: "overdue", label: `${count} ${count === 1 ? "Tag" : "Tage"} drüber`, tone: "danger" };
  }
  const completedToday = task.lastCompletedAt ? startOfDay(task.lastCompletedAt).getTime() === startOfDay(now).getTime() : false;
  if (due <= now || days === 0) {
    if (completedToday && due > now) return { kind: "doneToday", label: "Erledigt heute", tone: "success" };
    return { kind: "due", label: "Heute fällig", tone: "accent" };
  }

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

/** Color family of a routine on its tile and in its sheet: red overdue, orange due today, green upcoming, neutral otherwise. */
export type HouseholdStatusTone = "danger" | "warning" | "success" | "neutral";

export function householdStatusTone(kind: DueKind): HouseholdStatusTone {
  if (kind === "overdue") return "danger";
  if (kind === "due") return "warning";
  if (kind === "upcoming") return "success";
  return "neutral";
}

/** The one status line of a tile: "2 Tage drüber", "Heute, 18:00", "Morgen, 09:30", "Erledigt heute". */
export function householdTileStatus(task: HouseholdTask, now: Date = new Date()) {
  const state = householdDueState(task, now);
  const time = householdTimeLabel(task.nextDueAt);
  if (state.kind === "due") return time ? `Heute, ${time}` : state.label;
  if (state.kind === "upcoming") return time ? `${state.label}, ${time}` : state.label;
  return state.label;
}

/** The large line of the detail sheet: the status with a capital letter ("In 3 Tagen"). */
export function householdSheetHeadline(state: DueState) {
  return state.label.charAt(0).toUpperCase() + state.label.slice(1);
}

/** The line under the headline: "War fällig am Sonntag, 6. Dezember", "Mittwoch, 9. Dezember, 18:00". */
export function householdSheetDateLine(task: HouseholdTask, now: Date = new Date()) {
  const date = parseDate(task.nextDueAt);
  if (!date) return "Noch nicht geplant";
  const day = date.toLocaleDateString("de-DE", { day: "numeric", month: "long", weekday: "long" });
  const kind = householdDueState(task, now).kind;
  if (kind === "overdue") return `War fällig am ${day}`;
  if (kind === "doneToday") return `Wieder fällig am ${day}`;
  return `${day}, ${householdTimeLabel(task.nextDueAt)}`;
}

/** The person shown on a tile: who finished it today, otherwise whose turn it is. None for both and private. */
export function tilePerson(task: HouseholdTask, done: boolean) {
  if (!task.shared) return null;
  return done ? task.lastCompletedBy : task.assignee;
}

/** The sections of the wide grid, empty ones are left out. The tasks keep the order they come in. */
export function householdGroups(tasks: HouseholdTask[], now: Date = new Date()) {
  const groups: { kinds: DueKind[]; title: string }[] = [
    { kinds: ["overdue", "due"], title: "Fällig" },
    { kinds: ["upcoming"], title: "Demnächst" },
    { kinds: ["doneToday"], title: "Heute erledigt" },
    { kinds: ["open"], title: "Ohne Termin" }
  ];
  return groups
    .map(({ kinds, title }) => ({ tasks: tasks.filter((task) => kinds.includes(householdDueState(task, now).kind)), title }))
    .filter((group) => group.tasks.length > 0);
}
