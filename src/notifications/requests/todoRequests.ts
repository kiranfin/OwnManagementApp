import { Todo } from "../../types";
import { buildDateRequest } from "./dateRequest";

/** Custom reminder time if set, otherwise the todo's start. */
function todoNotificationDate(todo: Todo) {
  if (todo.status !== "OPEN" || todo.reminderEnabled === false) return null;
  const value = todo.reminderAt ?? todo.startAt;
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function todoNotificationBody(todo: Todo) {
  if (!todo.reminderAt || !todo.startAt) return "Das Todo startet jetzt.";
  const startAt = new Date(todo.startAt);
  return `Startet um ${startAt.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}.`;
}

export function buildTodoRequests(todos: Todo[]) {
  return todos.flatMap((todo) => {
    const date = todoNotificationDate(todo);
    if (!date || date <= new Date()) return [];

    return [
      buildDateRequest({
        body: todoNotificationBody(todo),
        data: { itemId: todo.id, module: "todos" },
        date,
        identifier: `todo-start-${todo.id}`,
        title: todo.title
      })
    ];
  });
}
