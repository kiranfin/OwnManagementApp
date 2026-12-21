import { tagTone } from "../../components/ui/tagInk";
import { PriorityLane, Todo } from "../../types";
import { groupTodosByDay, startOfWeek } from "../../utils/calendarGrid";
import { addDays, dayDiff, formatClock, startOfDay, toIsoDate } from "../../utils/todoDates";
import { coversDay, isOverdue, openTodoCounts, startForDay } from "../../utils/todoRange";
import { isHexColor } from "../../theme/userColor";
import type { PillTone } from "../parts/tones";

/** Todos that can be ticked in a widget: open ones of the backend. Entries of the device calendar are not shown. */
export function openTodos(todos: Todo[]) {
  return todos.filter((todo) => todo.status === "OPEN" && !todo.source);
}

/** "1 Tag drüber" / "3 Tage drüber", the wording of the household and todo lists. */
export function overdueLabel(todo: Todo, now: Date) {
  const last = todo.endAt && new Date(todo.endAt) > new Date(todo.startAt ?? 0) ? todo.endAt : todo.startAt;
  const days = Math.max(1, -dayDiff(last ?? now, now));
  return `${days} ${days === 1 ? "Tag" : "Tage"} drüber`;
}

/** Open todos that are overdue or happen today, overdue first, then by start time. Todos without a date are left out. */
export function todayTodos(todos: Todo[], now: Date) {
  const today = startOfDay(now);
  const relevant = openTodos(todos).filter((todo) => todo.startAt && (isOverdue(todo, now) || coversDay(todo, today)));
  const overdue = relevant.filter((todo) => isOverdue(todo, now));
  const rest = relevant.filter((todo) => !isOverdue(todo, now));
  const byStart = (a: Todo, b: Todo) => startForDay(a, today).getTime() - startForDay(b, today).getTime();
  return [...overdue.sort(byStart), ...rest.sort(byStart)];
}

/** The count line numbers: todos of today (including overdue) and how many of them are overdue. */
export function todayCounts(todos: Todo[], now: Date) {
  const list = todayTodos(todos, now);
  return { open: list.length, overdue: list.filter((todo) => isOverdue(todo, now)).length };
}

/** "4 offen, 1 drüber" for the heading lines. */
export function countLine(counts: { open: number; overdue: number }) {
  return counts.overdue ? `${counts.open} offen, ${counts.overdue} drüber` : `${counts.open} offen`;
}

/**
 * The todo to do next today: the first one that has not started yet, else the first open one of today.
 * Overdue todos are not "next", they have their own line.
 */
export function nextTodo(todos: Todo[], now: Date) {
  const today = todayTodos(todos, now).filter((todo) => !isOverdue(todo, now));
  return today.find((todo) => todo.startAt && new Date(todo.startAt) >= now) ?? today[0] ?? null;
}

/** "Heute, 14:30" or "Heute" for the 4x1 widget. */
export function nextTodoLine(todo: Todo, others: number) {
  const time = todo.allDay || !todo.startAt ? "Heute" : `Heute, ${formatClock(todo.startAt)}`;
  return others > 0 ? `${time}, danach ${others} weitere` : time;
}

/** Colors a calendar chip uses: the lane of the todo, the team color of a match, stone for device calendar entries. */
export type ChipTone = Exclude<PillTone, "plain">;

export function chipTone(todo: Todo): ChipTone {
  if (todo.color) return isHexColor(todo.color) ? todo.color : tagTone(todo.color);
  if (todo.source) return "stone";
  const lane: PriorityLane = todo.priorityLane;
  return lane === "MAIN" ? "accent" : lane === "SIDE" ? "amber" : "green";
}

export type DayChip = { id: string; title: string; tone: ChipTone };

export type DayCell = {
  chips: DayChip[];
  /** Day of the month. */
  number: number;
  date: Date;
  isToday: boolean;
  isPast: boolean;
  weekend: "sat" | "sun" | null;
};

/** Height of one chip with its gap, and of the day number, as drawn in the canvas. */
export const CHIP_HEIGHT = 15;
export const CHIP_GAP = 2;
export const DAY_NUMBER_HEIGHT = 22;
const CELL_PADDING = 8;

/** How many whole chips fit into a week row of the given height. The rest is cut off, no "+n" (see DESIGN.md). */
export function chipsThatFit(rowHeight: number) {
  const free = rowHeight - CELL_PADDING - DAY_NUMBER_HEIGHT;
  return Math.max(0, Math.floor((free + CHIP_GAP) / (CHIP_HEIGHT + CHIP_GAP)));
}

/** Weeks the calendar widget shows at most, from the current one on. */
export const MAX_CALENDAR_WEEKS = 4;
/** A week row lower than this is too cramped to read: a taller widget gets one more week only when it has this much. */
export const MIN_WEEK_ROW_HEIGHT = 95;

/**
 * How many weeks fit into `available` dp: 2 at least (the calendar layout starts at three rows), one more for every
 * `MIN_WEEK_ROW_HEIGHT`, at most 4. On a 5x3 that is 2 weeks, 5x4 3 weeks, 5x5 4 weeks.
 */
export function weeksThatFit(available: number) {
  return Math.min(MAX_CALENDAR_WEEKS, Math.max(2, Math.floor(available / MIN_WEEK_ROW_HEIGHT)));
}

/** The weeks of the calendar widgets: Monday first, `weekCount` rows, chips cut to what fits `rowHeight`. */
export function calendarWeeks(todos: Todo[], weekCount: number, rowHeight: number, now: Date): DayCell[][] {
  const open = todos.filter((todo) => todo.status === "OPEN" && todo.startAt);
  const byDay = groupTodosByDay(open);
  const limit = chipsThatFit(rowHeight);
  const today = startOfDay(now);
  const first = startOfWeek(now);
  const weeks = Array.from({ length: weekCount }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day)));

  return weeks.map((week) =>
    week.map((date, index) => ({
      chips: (byDay.get(toIsoDate(date)) ?? []).slice(0, limit).map((todo) => ({ id: todo.id, title: todo.title, tone: chipTone(todo) })),
      date,
      isPast: date.getTime() < today.getTime(),
      isToday: date.getTime() === today.getTime(),
      number: date.getDate(),
      weekend: index === 5 ? ("sat" as const) : index === 6 ? ("sun" as const) : null
    }))
  );
}

/** "Dezember" for the month heading. */
export function monthName(date: Date) {
  return date.toLocaleDateString("de-DE", { month: "long" });
}

/** The overall count of the calendar widgets, like the card on Heute. */
export function calendarCounts(todos: Todo[], now: Date) {
  return openTodoCounts(todos.filter((todo) => !todo.source), now);
}
