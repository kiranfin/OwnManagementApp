import { laneName } from "../../components/todos/lanes";
import { Todo } from "../../types";
import { subtaskSummary } from "../../utils/subtasks";
import { dayDiff, formatClock, formatDayLabel } from "../../utils/todoDates";
import { TODO_CATEGORY } from "../notificationKinds";
import { buildDateRequest } from "./dateRequest";
import { todoSnoozeId, todoStartId } from "./reminderIds";
import { activeSnooze, Snoozes, snoozeKey } from "./snooze";

/** A start less than this long ago still counts as "Jetzt". */
const NOW_TOLERANCE_MS = 60_000;

/** Custom reminder time if set, otherwise the todo's start. */
function todoNotificationDate(todo: Todo) {
  if (todo.status !== "OPEN" || todo.reminderEnabled === false) return null;
  const value = todo.reminderAt ?? todo.startAt;
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dayWord(start: Date, fireDate: Date) {
  const diff = dayDiff(start, fireDate);
  if (diff === 0) return "Heute";
  return diff === 1 ? "Morgen" : formatDayLabel(start);
}

/** When it happens, seen from the moment the reminder fires: "Heute 14:00 bis 15:30", "Jetzt", "Seit 14:00". */
function whenText(todo: Todo, fireDate: Date) {
  if (!todo.startAt) return "Jetzt";
  const start = new Date(todo.startAt);
  if (fireDate.getTime() >= start.getTime() + NOW_TOLERANCE_MS) return `Seit ${formatClock(start)}`;
  if (fireDate.getTime() >= start.getTime() - NOW_TOLERANCE_MS) return "Jetzt";
  const end = todo.endAt ? ` bis ${formatClock(todo.endAt)}` : "";
  return `${dayWord(start, fireDate)} ${formatClock(start)}${end}`;
}

/** "Heute 14:00 bis 15:30 · Uni" or "Jetzt · Haupt", with "· 2 von 5 erledigt" when the todo has subtasks. */
function todoNotificationBody(todo: Todo, fireDate: Date) {
  const progress = subtaskSummary(todo);

  return `${whenText(todo, fireDate)} · ${laneName(todo.priorityLane)}${progress ? ` · ${progress}` : ""}`;
}

/** One reminder per open todo with a reminder or start time ahead, plus the snooze that brings it back. Not repeated daily. */
export function buildTodoRequests(todos: Todo[], snoozes: Snoozes, now = new Date()) {
  return todos.flatMap((todo) => {
    const date = todoNotificationDate(todo);
    if (!date) return [];

    const until = activeSnooze(snoozes, snoozeKey("todos", todo.id), now, date);
    const request = (fireDate: Date, identifier: string) =>
      buildDateRequest({
        body: todoNotificationBody(todo, fireDate),
        categoryIdentifier: TODO_CATEGORY,
        data: { itemId: todo.id, module: "todos", ...(todo.startAt ? { startAt: todo.startAt } : {}) },
        date: fireDate,
        identifier,
        kind: "todo",
        title: todo.title
      });

    return [...(date > now && !until ? [request(date, todoStartId(todo.id))] : []), ...(until ? [request(until, todoSnoozeId(todo.id))] : [])];
  });
}
