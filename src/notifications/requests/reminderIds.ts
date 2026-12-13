import { toIsoDate } from "../../utils/todoDates";

export const todoStartId = (todoId: string) => `todo-start-${todoId}`;
export const todoSnoozeId = (todoId: string) => `todo-snooze-${todoId}`;
export const watchSnoozeId = (itemId: string) => `watch-snooze-${itemId}`;
export const householdDueId = (taskId: string, date: Date) => `household-due-${taskId}-${toIsoDate(date)}`;
export const householdSnoozeId = (taskId: string) => `household-snooze-${taskId}`;

/** True when a scheduled notification is one of the reminders of this todo or household task. */
export function isReminderOf(kind: "household" | "todo", itemId: string, identifier: string) {
  if (kind === "todo") return identifier === todoStartId(itemId) || identifier === todoSnoozeId(itemId);
  return identifier === householdSnoozeId(itemId) || identifier.startsWith(`household-due-${itemId}-`);
}
