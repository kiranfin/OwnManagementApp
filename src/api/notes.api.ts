import { apiRequest } from "./client";
import { Note } from "../types";

export type NoteFilters = {
  search?: string;
  tag?: string;
};

export type CreateNoteInput = {
  title: string;
  content: string;
  tags?: string[];
  pinned?: boolean;
};

export type UpdateNoteInput = Partial<CreateNoteInput>;

function toQuery(filters: NoteFilters) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.tag) params.set("tag", filters.tag);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const notesApi = {
  list: (token: string, filters: NoteFilters = {}) => apiRequest<Note[]>(`/notes${toQuery(filters)}`, { token }),
  get: (token: string, id: string) => apiRequest<Note>(`/notes/${id}`, { token }),
  create: (token: string, input: CreateNoteInput) => apiRequest<Note>("/notes", { body: input, method: "POST", token }),
  update: (token: string, id: string, input: UpdateNoteInput) => apiRequest<Note>(`/notes/${id}`, { body: input, method: "PATCH", token }),
  pin: (token: string, id: string) => apiRequest<Note>(`/notes/${id}/pin`, { method: "PATCH", token }),
  unpin: (token: string, id: string) => apiRequest<Note>(`/notes/${id}/unpin`, { method: "PATCH", token }),
  remove: (token: string, id: string) => apiRequest<{ success: true }>(`/notes/${id}`, { method: "DELETE", token })
};
