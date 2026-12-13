import { Todo, TodoSubtask } from "../types";

/** The subtasks of a todo in list order (device calendar entries and old caches have none). */
export function subtasksOf(todo: Pick<Todo, "subtasks">): TodoSubtask[] {
  return todo.subtasks ?? [];
}

/** Done and total count of the checklist, null when the todo has no subtasks. */
export function subtaskProgress(todo: Pick<Todo, "subtasks">): { done: number; total: number } | null {
  const subtasks = subtasksOf(todo);

  return subtasks.length ? { done: subtasks.filter((subtask) => subtask.done).length, total: subtasks.length } : null;
}

/** "2/5" for rows and the calendar, null without subtasks. */
export function subtaskCountLabel(todo: Pick<Todo, "subtasks">): string | null {
  const progress = subtaskProgress(todo);

  return progress ? `${progress.done}/${progress.total}` : null;
}

/** "2 von 5 erledigt" for notifications, null without subtasks. */
export function subtaskSummary(todo: Pick<Todo, "subtasks">): string | null {
  const progress = subtaskProgress(todo);

  return progress ? `${progress.done} von ${progress.total} erledigt` : null;
}

/** The list with one subtask changed. */
export function patchSubtask(subtasks: TodoSubtask[], id: string, patch: Partial<Pick<TodoSubtask, "done" | "title">>): TodoSubtask[] {
  return subtasks.map((subtask) => (subtask.id === id ? { ...subtask, ...patch } : subtask));
}

/** The list with the subtask at `index` moved one place up (-1) or down (+1), positions renumbered. Unchanged at the ends. */
export function moveSubtask(subtasks: TodoSubtask[], id: string, direction: -1 | 1): TodoSubtask[] {
  const from = subtasks.findIndex((subtask) => subtask.id === id);
  const to = from + direction;

  if (from < 0 || to < 0 || to >= subtasks.length) return subtasks;

  const moved = [...subtasks];
  [moved[from], moved[to]] = [moved[to], moved[from]];

  return moved.map((subtask, position) => ({ ...subtask, position }));
}

/** The list sorted like the backend answered after a reorder (by `position`). */
export function orderSubtasks(subtasks: TodoSubtask[]): TodoSubtask[] {
  return [...subtasks].sort((a, b) => a.position - b.position);
}
