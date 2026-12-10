import { CreateTodoInput } from "../api/todos.api";
import { Todo } from "../types";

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
    reminderAt: input.reminderAt ?? null,
    reminderEnabled: input.reminderEnabled ?? true,
    startAt: input.startAt ?? null,
    status: "OPEN",
    title: input.title
  };
}
