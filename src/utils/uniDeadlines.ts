import { StatusTone } from "../components/ui/StatusPill";
import { Todo } from "../types";
import { countdownLabel, startOfWeek } from "./uni";
import { addDays, dayDiff, formatClock, formatDayLabel } from "./todoDates";

const ILIAS_KEY_PREFIX = "ilias:";
/** The backend makes a todo of every exam, so it shows in the todo calendar. It is no submission. */
const EXAM_KEY_PREFIX = "exam:";
const SOON_DAYS = 7;
const DONE_LIMIT = 10;

/** The todo the backend made of an exam date. */
export const isExamTodo = (todo: Pick<Todo, "externalKey">): boolean => Boolean(todo.externalKey?.startsWith(EXAM_KEY_PREFIX));

/** A submission of the Uni module: imported from ILIAS, or made by hand for a course. Device calendar entries and exam todos never are. */
export function isUniDeadline(todo: Todo): boolean {
  if (todo.source || todo.status === "ARCHIVED" || isExamTodo(todo)) return false;

  return Boolean(todo.uniCourseId) || Boolean(todo.externalKey?.startsWith(ILIAS_KEY_PREFIX));
}

/** The moment a submission is due. Imported ones have it as start and end, a hand made one may have none. */
export const deadlineDue = (todo: Todo): string | null => todo.endAt ?? todo.startAt;

const byDue = (a: Todo, b: Todo) => new Date(deadlineDue(a) ?? 0).getTime() - new Date(deadlineDue(b) ?? 0).getTime();

export type DeadlineGroup = { key: string; label: string; todos: Todo[] };

function monthLabel(due: string, now: Date): string {
  const date = new Date(due);
  const month = date.toLocaleDateString("de-DE", { month: "long" });

  return date.getFullYear() === now.getFullYear() ? month : `${month} ${date.getFullYear()}`;
}

/**
 * The Fristen tab: what is overdue, this week, then one group per month, submissions without a date, and the last
 * finished ones. Open ones are ordered by due date.
 */
export function groupDeadlines(todos: Todo[], now = new Date()): DeadlineGroup[] {
  const weekEnd = addDays(startOfWeek(now), 7).getTime();
  const open = todos.filter((todo) => todo.status === "OPEN").sort(byDue);
  const groups = new Map<string, DeadlineGroup>();
  const push = (key: string, label: string, todo: Todo) => groups.set(key, { key, label, todos: [...(groups.get(key)?.todos ?? []), todo] });

  for (const todo of open) {
    const due = deadlineDue(todo);

    if (!due) push("none", "Ohne Frist", todo);
    else if (new Date(due).getTime() < now.getTime()) push("overdue", "Überfällig", todo);
    else if (new Date(due).getTime() < weekEnd) push("week", "Diese Woche", todo);
    else push(`month-${due.slice(0, 7)}`, monthLabel(due, now), todo);
  }

  const done = todos
    .filter((todo) => todo.status === "DONE")
    .sort((a, b) => new Date(b.completedAt ?? 0).getTime() - new Date(a.completedAt ?? 0).getTime())
    .slice(0, DONE_LIMIT);
  if (done.length) groups.set("done", { key: "done", label: "Erledigt", todos: done });

  const order = (key: string) => (key === "overdue" ? 0 : key === "week" ? 1 : key === "none" ? 3 : key === "done" ? 4 : 2);
  return [...groups.values()].sort((a, b) => order(a.key) - order(b.key) || a.key.localeCompare(b.key));
}

/** "So, 20. Dez, 23:59" under a submission. */
export function deadlineWhen(todo: Todo): string {
  const due = deadlineDue(todo);
  return due ? `${formatDayLabel(due)}, ${formatClock(due)}` : "Ohne Frist";
}

/** The pill at the right of a submission: the countdown, amber within a week, red when it is over. */
export function deadlinePill(todo: Todo, now = new Date()): { label: string; tone: StatusTone } {
  if (todo.status === "DONE") return { label: "erledigt", tone: "neutral" };

  const due = deadlineDue(todo);
  if (!due) return { label: "offen", tone: "neutral" };
  if (new Date(due).getTime() <= now.getTime()) return { label: "überfällig", tone: "danger" };

  return { label: countdownLabel(due, now), tone: dayDiff(due, now) <= SOON_DAYS ? "warning" : "neutral" };
}

/** Submissions that fall into the week starting on `weekStart`, in due order. Finished ones stay, the row shows them struck out. */
export function deadlinesOfWeek(todos: Todo[], weekStart: Date): Todo[] {
  const from = weekStart.getTime();
  const to = addDays(weekStart, 7).getTime();

  return todos
    .filter((todo) => {
      const due = deadlineDue(todo);
      return due !== null && new Date(due).getTime() >= from && new Date(due).getTime() < to && todo.status !== "ARCHIVED";
    })
    .sort(byDue);
}

/** The open and the finished submissions of one course, both in due order (the finished ones newest first). */
export function deadlinesOfCourse(todos: Todo[], courseId: string): { done: Todo[]; open: Todo[] } {
  const own = todos.filter((todo) => todo.uniCourseId === courseId && isUniDeadline(todo));

  return { done: own.filter((todo) => todo.status === "DONE").sort((a, b) => byDue(b, a)), open: own.filter((todo) => todo.status === "OPEN").sort(byDue) };
}
