import { apiRequest } from "./client";
import { HouseholdCompletion, HouseholdTask, RecurrenceType } from "../types";

export type CreateHouseholdInput = {
  title: string;
  description?: string;
  icon?: string;
  recurrenceType: RecurrenceType;
  interval?: number;
  nextDueAt?: string;
  /** Only sent inside a household. The backend makes the routine shared or private. */
  shared?: boolean;
  /** Who has to do it. Null or missing means both. Shared routines only. */
  assigneeId?: string | null;
  /** Hands the routine to the other member after each completion. */
  rotate?: boolean;
};

export type UpdateHouseholdInput = Omit<Partial<CreateHouseholdInput>, "interval"> & {
  interval?: number | null;
};

/** Size of one page of the history. A shorter page is the last one. */
export const COMPLETIONS_PAGE_SIZE = 20;

export const householdApi = {
  list: (token: string) => apiRequest<HouseholdTask[]>("/household", { token }),
  get: (token: string, id: string) => apiRequest<HouseholdTask>(`/household/${id}`, { token }),
  create: (token: string, input: CreateHouseholdInput) =>
    apiRequest<HouseholdTask>("/household", { body: input, method: "POST", token }),
  update: (token: string, id: string, input: UpdateHouseholdInput) =>
    apiRequest<HouseholdTask>(`/household/${id}`, { body: input, method: "PATCH", token }),
  complete: (token: string, id: string) => apiRequest<HouseholdTask>(`/household/${id}/complete`, { method: "PATCH", token }),
  /** History of a routine, newest first. `cursor` is the id of the last entry of the previous page. */
  completions: (token: string, id: string, cursor?: string) =>
    apiRequest<HouseholdCompletion[]>(`/household/${id}/completions?limit=${COMPLETIONS_PAGE_SIZE}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { token }),
  remove: (token: string, id: string) => apiRequest<{ success: true }>(`/household/${id}`, { method: "DELETE", token })
};
