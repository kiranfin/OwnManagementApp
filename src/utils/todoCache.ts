import { CreateTodoInput } from "../api/todos.api";
import { Todo, TodoSubtask } from "../types";
import { replaceById } from "./listCache";

/** Backend defaults of a new todo (Prisma schema), so the optimistic copy looks like the saved one. */
const DEFAULT_LANE = "SIDE";
const DEFAULT_AREA = "PERSONAL";

/**
 * The todo as it will come back from the backend, shown while the create request is still running.
 * It carries a temporary id until the answer replaces it.
 */
export function optimisticTodo(input: CreateTodoInput, id: string): Todo {
  return {
    area: input.area ?? DEFAULT_AREA,
    calendarEnabled: false,
    category: null,
    completedAt: null,
    description: input.description ?? null,
    endAt: input.endAt ?? null,
    externalKey: input.externalKey ?? null,
    id,
    priorityLane: input.priorityLane ?? DEFAULT_LANE,
    recurrenceInterval: input.recurrenceInterval ?? null,
    recurrenceType: input.recurrenceType ?? null,
    recurrenceUntil: input.recurrenceUntil ?? null,
    recurrenceWeekdays: input.recurrenceWeekdays ?? [],
    reminderAt: input.reminderAt ?? null,
    reminderEnabled: input.reminderEnabled ?? true,
    startAt: input.startAt ?? null,
    status: "OPEN",
    subtasks: (input.subtasks ?? []).map((title, position) => ({ done: false, id: `${id}-subtask-${position}`, position, title })),
    title: input.title,
    uniCourseId: input.uniCourseId ?? null
  };
}

/**
 * Puts the answer of `complete` into the list: the finished todo replaces its entry and the next occurrence of a
 * repeating todo is added (once, also when the answer is applied twice). No reload of the list is needed.
 */
export function applyCompletion(list: Todo[], completed: Todo, next: Todo | null): Todo[] {
  const withCompleted = replaceById(list, completed.id, completed);

  return next ? replaceById(withCompleted, next.id, next) : withCompleted;
}

/** The completed todo of a complete answer without its `next` field, as the cache stores it. */
export function splitCompletion<T extends Todo & { next: Todo | null }>(result: T): { completed: Todo; next: Todo | null } {
  const { next, ...completed } = result;

  return { completed, next };
}

/**
 * After a reopen: the follow-up occurrence the backend deleted is dropped from the list. It is the open todo of the same
 * series that starts after the reopened one.
 */
export function dropFollowUp(list: Todo[], reopened: Todo): Todo[] {
  if (!reopened.seriesId || !reopened.startAt) return list;
  const reopenedStart = new Date(reopened.startAt).getTime();

  return list.filter(
    (entry) =>
      entry.id === reopened.id ||
      entry.seriesId !== reopened.seriesId ||
      entry.status !== "OPEN" ||
      !entry.startAt ||
      new Date(entry.startAt).getTime() <= reopenedStart
  );
}

/** The list with the subtasks of one todo changed. Other todos keep their identity. */
export function patchTodoSubtasks(list: Todo[], todoId: string, change: (subtasks: TodoSubtask[]) => TodoSubtask[]): Todo[] {
  return list.map((todo) => (todo.id === todoId ? { ...todo, subtasks: change(todo.subtasks ?? []) } : todo));
}
