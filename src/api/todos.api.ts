import { apiRequest } from "./client";
import { Area, PriorityLane, Todo } from "../types";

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
};

export type UpdateTodoInput = {
  title?: string;
  description?: string | null;
  area?: Area;
  priorityLane?: PriorityLane;
  startAt?: string | null;
  endAt?: string | null;
  reminderAt?: string | null;
  reminderEnabled?: boolean;
};

export const todosApi = {
  list: (token: string) => apiRequest<Todo[]>("/todos", { token }),
  create: (token: string, input: CreateTodoInput) => apiRequest<Todo>("/todos", { body: input, method: "POST", token }),
  update: (token: string, id: string, input: UpdateTodoInput) =>
    apiRequest<Todo>(`/todos/${id}`, { body: input, method: "PATCH", token }),
  complete: (token: string, id: string) => apiRequest<Todo>(`/todos/${id}/complete`, { method: "PATCH", token }),
  reopen: (token: string, id: string) => apiRequest<Todo>(`/todos/${id}/reopen`, { method: "PATCH", token }),
  remove: (token: string, id: string) => apiRequest<{ success: true }>(`/todos/${id}`, { method: "DELETE", token })
};
