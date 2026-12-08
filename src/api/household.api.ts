import { apiRequest } from "./client";
import { HouseholdTask, RecurrenceType } from "../types";

export type CreateHouseholdInput = {
  title: string;
  description?: string;
  icon?: string;
  recurrenceType: RecurrenceType;
  interval?: number;
  nextDueAt?: string;
  /** Only sent inside a household. The backend makes the routine shared or private. */
  shared?: boolean;
};

export type UpdateHouseholdInput = Omit<Partial<CreateHouseholdInput>, "interval"> & {
  interval?: number | null;
};

export const householdApi = {
  list: (token: string) => apiRequest<HouseholdTask[]>("/household", { token }),
  create: (token: string, input: CreateHouseholdInput) =>
    apiRequest<HouseholdTask>("/household", { body: input, method: "POST", token }),
  update: (token: string, id: string, input: UpdateHouseholdInput) =>
    apiRequest<HouseholdTask>(`/household/${id}`, { body: input, method: "PATCH", token }),
  complete: (token: string, id: string) => apiRequest<HouseholdTask>(`/household/${id}/complete`, { method: "PATCH", token }),
  remove: (token: string, id: string) => apiRequest<{ success: true }>(`/household/${id}`, { method: "DELETE", token })
};
