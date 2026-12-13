import { apiRequest } from "./client";
import { Birthday, GiftIdea } from "../types";

export type CreateBirthdayInput = {
  name: string;
  day: number;
  month: number;
  year?: number;
  note?: string;
  /** Days before for the early reminder, 0 = none, left out = the app's default. */
  leadDays?: number;
};

export type UpdateBirthdayInput = {
  name?: string;
  day?: number;
  month?: number;
  /** null clears the year. */
  year?: number | null;
  /** null clears the note. */
  note?: string | null;
  /** null goes back to the app's default. */
  leadDays?: number | null;
};

export type CreateGiftInput = {
  title: string;
  note?: string;
  url?: string;
  priceCents?: number;
};

/** `note`, `url` and `priceCents` take null to clear them, `done` marks the idea as bought. */
export type UpdateGiftInput = {
  done?: boolean;
  note?: string | null;
  priceCents?: number | null;
  title?: string;
  url?: string | null;
};

/** One person of the contacts import. */
export type ImportBirthdayEntry = { day: number; month: number; name: string; year?: number };

/** Counts of an import: `invalid` entries have an impossible date (31 Apr), `skipped` ones exist already (same name and day). */
export type ImportBirthdaysResult = { created: number; invalid: number; skipped: number };

export const birthdaysApi = {
  list: (token: string) => apiRequest<Birthday[]>("/birthdays", { token }),
  create: (token: string, input: CreateBirthdayInput) =>
    apiRequest<Birthday>("/birthdays", { body: input, method: "POST", token }),
  update: (token: string, id: string, input: UpdateBirthdayInput) =>
    apiRequest<Birthday>(`/birthdays/${id}`, { body: input, method: "PATCH", token }),
  /** Creates many people at once, up to 200. Duplicates (same name and day) are skipped. */
  importMany: (token: string, entries: ImportBirthdayEntry[]) =>
    apiRequest<ImportBirthdaysResult>("/birthdays/import", { body: { entries }, method: "POST", token }),
  addGift: (token: string, birthdayId: string, input: CreateGiftInput) =>
    apiRequest<GiftIdea>(`/birthdays/${birthdayId}/gifts`, { body: input, method: "POST", token }),
  updateGift: (token: string, id: string, input: UpdateGiftInput) =>
    apiRequest<GiftIdea>(`/birthdays/gifts/${id}`, { body: input, method: "PATCH", token }),
  removeGift: (token: string, id: string) => apiRequest<{ success: true }>(`/birthdays/gifts/${id}`, { method: "DELETE", token }),
  /** Removes the bought ideas of a person. */
  clearDoneGifts: (token: string, birthdayId: string) =>
    apiRequest<{ removed: number; success: true }>(`/birthdays/${birthdayId}/gifts?done=true`, { method: "DELETE", token }),
  remove: (token: string, id: string) => apiRequest<{ success: true }>(`/birthdays/${id}`, { method: "DELETE", token })
};
