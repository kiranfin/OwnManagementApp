import { householdDaysUntil, householdDueState, householdRecurrenceText, sortHouseholdTasks } from "../../components/household/householdTask";
import { HouseholdTask } from "../../types";
import { isForMe } from "../../utils/people";
import { WidgetIcon } from "../icons";

/** How a due label is colored: red when overdue, amber today, plain otherwise. */
export type DueTone = "amber" | "plain" | "red";

export type HouseholdRow = {
  /** True while the routine is overdue or due today, only those get a check. */
  due: boolean;
  icon: WidgetIcon;
  id: string;
  label: string;
  recurrence: string;
  title: string;
  tone: DueTone;
};

export type HouseholdView = {
  /** Routines that are neither overdue nor due. */
  ok: number;
  /** Overdue and due routines. */
  dueCount: number;
  /** The routines, overdue first, then by due date. */
  rows: HouseholdRow[];
  total: number;
};

const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const WEEK_DAYS = 7;

/** The few household icons a widget can draw, by the icon key chosen in the app. Everything else is the house. */
const ICONS: Record<string, WidgetIcon> = {
  "bed-double": "bed",
  droplets: "drop",
  flower: "leaf",
  "flower-2": "leaf",
  leaf: "leaf",
  sprout: "leaf",
  "trash-2": "trash",
  utensils: "utensils",
  wind: "wind"
};

const iconFor = (task: HouseholdTask): WidgetIcon => (task.icon ? ICONS[task.icon] : undefined) ?? "home";

/** "2 Tage drüber", "Heute", "Morgen", "Do" within a week, then "in 12 Tagen". */
export function dueLabel(task: HouseholdTask) {
  const state = householdDueState(task);
  if (state.kind === "overdue") return state.label;
  if (state.kind === "due") return "Heute";
  const days = householdDaysUntil(task.nextDueAt);
  if (days === null) return "Offen";
  if (days === 1) return "Morgen";
  if (days < WEEK_DAYS) return WEEKDAYS[new Date(task.nextDueAt ?? 0).getDay()];
  return `in ${days} Tagen`;
}

function rowFor(task: HouseholdTask): HouseholdRow {
  const { kind } = householdDueState(task);
  const due = kind === "overdue" || kind === "due";
  return {
    due,
    icon: iconFor(task),
    id: task.id,
    label: dueLabel(task),
    recurrence: householdRecurrenceText(task),
    title: task.title,
    tone: kind === "overdue" ? "red" : due ? "amber" : "plain"
  };
}

/** What the Haushalt widget shows: the routines for the user with their due label and how many are still fine. */
export function buildHouseholdView(tasks: HouseholdTask[], userId: string | undefined): HouseholdView {
  const rows = sortHouseholdTasks(tasks.filter((task) => isForMe(task, userId))).map(rowFor);
  const dueCount = rows.filter((row) => row.due).length;
  return { dueCount, ok: rows.length - dueCount, rows, total: rows.length };
}

/** "4 von 7 ok", or "Alles ok" when nothing is due. */
export function okLine(view: HouseholdView) {
  return view.dueCount === 0 && view.total > 0 ? "Alles ok" : `${view.ok} von ${view.total} ok`;
}

/** "2 fällig" above the first routine of the 2x1 widget, "Alles ok" when nothing is due, "Haushalt" without routines. */
export function dueCountLine(view: HouseholdView) {
  if (view.total === 0) return "Haushalt";
  return view.dueCount > 0 ? `${view.dueCount} fällig` : "Alles ok";
}

/** "2 Tage drüber, noch 1 fällig" for the first row of a bar: what is wrong and how much is left. */
export function barLine(view: HouseholdView) {
  const [first] = view.rows;
  if (!first) return "";
  const rest = view.dueCount - (first.due ? 1 : 0);
  return rest > 0 ? `${first.label}, noch ${rest} fällig` : first.label;
}
