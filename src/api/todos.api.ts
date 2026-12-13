import { apiRequest } from "./client";
import { Area, PriorityLane, RecurrenceType, Todo, TodoSubtask } from "../types";

/** The repeat rule as the backend takes it. On update `null` stops repeating or clears a field. */
export type RecurrenceInput = {
  recurrenceType?: RecurrenceType | null;
  recurrenceInterval?: number | null;
  recurrenceWeekdays?: number[];
  recurrenceUntil?: string | null;
};

export type CreateTodoInput = {
  title: string;
  description?: string;
  area?: Area;
  priorityLane?: PriorityLane;
  startAt?: string;
  endAt?: string;
  reminderAt?: string;
  reminderEnabled?: boolean;
  /** Key of the device calendar event this todo is taken over from. */
  externalKey?: string;
  recurrenceType?: RecurrenceType;
  recurrenceInterval?: number;
  recurrenceWeekdays?: number[];
  recurrenceUntil?: string;
  /** Titles of the subtasks, in order. */
  subtasks?: string[];
  /** Uni course of a submission added by hand. */
  uniCourseId?: string;
};

export type UpdateTodoInput = RecurrenceInput & {
  title?: string;
  description?: string | null;
  area?: Area;
  priorityLane?: PriorityLane;
  startAt?: string | null;
  endAt?: string | null;
  reminderAt?: string | null;
  reminderEnabled?: boolean;
};

export type UpdateSubtaskInput = { done?: boolean; title?: string };

/** Answer of complete: the finished todo plus the next occurrence of a repeating one (null otherwise or when the series ended). */
export type CompleteTodoResult = Todo & { next: Todo | null };

export const todosApi = {
  list: (token: string) => apiRequest<Todo[]>("/todos", { token }),
  create: (token: string, input: CreateTodoInput) => apiRequest<Todo>("/todos", { body: input, method: "POST", token }),
  update: (token: string, id: string, input: UpdateTodoInput) =>
    apiRequest<Todo>(`/todos/${id}`, { body: input, method: "PATCH", token }),
  complete: (token: string, id: string) => apiRequest<CompleteTodoResult>(`/todos/${id}/complete`, { method: "PATCH", token }),
  reopen: (token: string, id: string) => apiRequest<Todo>(`/todos/${id}/reopen`, { method: "PATCH", token }),
  /** Skips one occurrence of a repeating todo: it is deleted and the next one created. */
  skip: (token: string, id: string) => apiRequest<{ next: Todo | null; success: true }>(`/todos/${id}/skip`, { method: "PATCH", token }),
  /** With `series` the open occurrence goes and done ones stay as history. */
  remove: (token: string, id: string, series = false) =>
    apiRequest<{ success: true }>(`/todos/${id}${series ? "?series=true" : ""}`, { method: "DELETE", token }),
  addSubtask: (token: string, todoId: string, title: string) =>
    apiRequest<TodoSubtask>(`/todos/${todoId}/subtasks`, { body: { title }, method: "POST", token }),
  updateSubtask: (token: string, id: string, input: UpdateSubtaskInput) =>
    apiRequest<TodoSubtask>(`/todos/subtasks/${id}`, { body: input, method: "PATCH", token }),
  removeSubtask: (token: string, id: string) => apiRequest<{ success: true }>(`/todos/subtasks/${id}`, { method: "DELETE", token }),
  /** `ids` lists every subtask of the todo in the new order. */
  reorderSubtasks: (token: string, todoId: string, ids: string[]) =>
    apiRequest<TodoSubtask[]>(`/todos/${todoId}/subtasks/order`, { body: { ids }, method: "PUT", token })
};
