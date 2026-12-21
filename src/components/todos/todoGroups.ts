import { Todo } from "../../types";
import { addDays, formatClock, formatDayLabel, formatShortDate, formatWeekday, startOfDay } from "../../utils/todoDates";
import { formatDayRange, isOverdue, startForDay } from "../../utils/todoRange";

export type GroupKey = "overdue" | "today" | "tomorrow" | "week" | "later" | "none";

export type TodoGroup = {
  key: GroupKey;
  label: string;
  todos: Todo[];
};

function byStart(a: Todo, b: Todo) {
  return new Date(a.startAt ?? 0).getTime() - new Date(b.startAt ?? 0).getTime();
}

function timeRange(todo: Todo) {
  if (!todo.startAt) return "";
  if (todo.allDay) return "Ganztägig";
  const start = formatClock(todo.startAt);
  return todo.endAt ? `${start} bis ${formatClock(todo.endAt)}` : start;
}

/** Short time line under a todo title, depending on the group it sits in. */
export function whenLabel(todo: Todo, group: GroupKey) {
  if (!todo.startAt) return "";
  const range = formatDayRange(todo);
  if (range) return range;
  if (group === "overdue") return formatDayLabel(todo.startAt);
  if (group === "today" || group === "tomorrow") return timeRange(todo);
  if (group === "week") return `${formatWeekday(todo.startAt)}, ${todo.allDay ? "ganztägig" : formatClock(todo.startAt)}`;
  return `${formatShortDate(todo.startAt)}, ${todo.allDay ? "ganztägig" : formatClock(todo.startAt)}`;
}

/** Sorts open todos into Überfällig, Heute, Morgen, Diese Woche, Später and Ohne Datum. Empty groups are dropped. */
export function groupTodos(todos: Todo[], now: Date): TodoGroup[] {
  const today = startOfDay(now);
  const tomorrow = addDays(today, 1);
  const dayAfter = addDays(today, 2);
  const nextMonday = addDays(today, ((8 - today.getDay()) % 7) || 7);

  // A todo over several days that already started counts as "today" until its last day has passed.
  const byStartFromToday = (a: Todo, b: Todo) => startForDay(a, today).getTime() - startForDay(b, today).getTime();

  const groups: Record<GroupKey, Todo[]> = { later: [], none: [], overdue: [], today: [], tomorrow: [], week: [] };
  for (const todo of todos) {
    // A played match stays in the calendar, but there is nothing left to do about it.
    if (todo.source === "tischtennis" && isOverdue(todo, now)) continue;
    if (!todo.startAt) {
      groups.none.push(todo);
      continue;
    }
    const start = startForDay(todo, today);
    if (isOverdue(todo, now)) groups.overdue.push(todo);
    else if (start < tomorrow) groups.today.push(todo);
    else if (start < dayAfter) groups.tomorrow.push(todo);
    else if (start < nextMonday) groups.week.push(todo);
    else groups.later.push(todo);
  }

  const result: TodoGroup[] = [
    { key: "overdue", label: "Überfällig", todos: groups.overdue.sort(byStart) },
    { key: "today", label: "Heute", todos: groups.today.sort(byStartFromToday) },
    { key: "tomorrow", label: "Morgen", todos: groups.tomorrow.sort(byStart) },
    { key: "week", label: "Diese Woche", todos: groups.week.sort(byStart) },
    { key: "later", label: "Später", todos: groups.later.sort(byStart) },
    { key: "none", label: "Ohne Datum", todos: groups.none }
  ];
  return result.filter((group) => group.todos.length > 0);
}
