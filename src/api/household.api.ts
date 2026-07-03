import { apiRequest } from "./client";
import { HouseholdTask, RecurrenceType } from "../types";

export type CreateHouseholdInput = {
  title: string;
  description?: string;
  recurrenceType: RecurrenceType;
  interval?: number;
  nextDueAt?: string;
};

export const householdApi = {
  list: (token: string) => apiRequest<HouseholdTask[]>("/household", { token }),
  create: (token: string, input: CreateHouseholdInput) =>
    apiRequest<HouseholdTask>("/household", { body: input, method: "POST", token }),
  complete: (token: string, id: string) => apiRequest<HouseholdTask>(`/household/${id}/complete`, { method: "PATCH", token }),
  remove: (token: string, id: string) => apiRequest<{ success: true }>(`/household/${id}`, { method: "DELETE", token })
};
