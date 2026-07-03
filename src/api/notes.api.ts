import { apiRequest } from "./client";
import { Note } from "../types";

export type CreateNoteInput = {
  title: string;
  content: string;
  tags?: string[];
  pinned?: boolean;
};

export const notesApi = {
  list: (token: string) => apiRequest<Note[]>("/notes", { token }),
  create: (token: string, input: CreateNoteInput) => apiRequest<Note>("/notes", { body: input, method: "POST", token }),
  pin: (token: string, id: string) => apiRequest<Note>(`/notes/${id}/pin`, { method: "PATCH", token }),
  unpin: (token: string, id: string) => apiRequest<Note>(`/notes/${id}/unpin`, { method: "PATCH", token }),
  remove: (token: string, id: string) => apiRequest<{ success: true }>(`/notes/${id}`, { method: "DELETE", token })
};
