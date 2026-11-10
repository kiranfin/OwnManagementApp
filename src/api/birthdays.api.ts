import { apiRequest } from "./client";
import { Birthday } from "../types";

export type CreateBirthdayInput = {
  name: string;
  day: number;
  month: number;
  year?: number;
  note?: string;
};

export type UpdateBirthdayInput = {
  name?: string;
  day?: number;
  month?: number;
  /** null clears the year. */
  year?: number | null;
  /** null clears the note. */
  note?: string | null;
};

export const birthdaysApi = {
  list: (token: string) => apiRequest<Birthday[]>("/birthdays", { token }),
  create: (token: string, input: CreateBirthdayInput) =>
    apiRequest<Birthday>("/birthdays", { body: input, method: "POST", token }),
  update: (token: string, id: string, input: UpdateBirthdayInput) =>
    apiRequest<Birthday>(`/birthdays/${id}`, { body: input, method: "PATCH", token }),
  remove: (token: string, id: string) => apiRequest<{ success: true }>(`/birthdays/${id}`, { method: "DELETE", token })
};
