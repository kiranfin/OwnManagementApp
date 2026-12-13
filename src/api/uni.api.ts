import { apiRequest } from "./client";
import { UniColor, UniCourse, UniEvent, UniEventsAnswer, UniFeedStatus, UniIliasLink, UniSettings, UniSource, UniToday } from "../types";

export type UpdateUniSettingsInput = Partial<UniSettings>;

/** Which ILIAS objects get which course. `courseId` null with `ignored` false takes them out of their course. */
export type AssignUniLinksInput = { courseId: string | null; ignored: boolean; objectKeys: string[] };

/** What the user may change on a course. The abbreviation has 1 to 4 characters. */
export type UpdateUniCourseInput = { abbreviation?: string; archived?: boolean; color?: UniColor; noDeadlines?: boolean };

/** Promote a date to an exam, or hide it. */
export type UpdateUniEventInput = { dismissed?: boolean; kind?: "EXAM" };

export const uniApi = {
  feeds: (token: string) => apiRequest<UniFeedStatus[]>("/uni/feeds", { token }),
  /** Saves the link and reads it at once. The backend answers 400 "Das ist kein ... Kalender Link" for a wrong link. */
  saveFeed: (token: string, source: UniSource, url: string) =>
    apiRequest<UniFeedStatus>(`/uni/feeds/${source}`, { body: { url }, method: "PUT", token }),
  removeFeed: (token: string, source: UniSource) => apiRequest<{ success: true }>(`/uni/feeds/${source}`, { method: "DELETE", token }),
  /** Syncs all feeds. 429 inside five minutes after the last sync. */
  syncNow: (token: string) => apiRequest<UniFeedStatus[]>("/uni/sync", { method: "POST", token }),
  settings: (token: string) => apiRequest<UniSettings>("/uni/settings", { token }),
  updateSettings: (token: string, input: UpdateUniSettingsInput) =>
    apiRequest<UniSettings>("/uni/settings", { body: input, method: "PATCH", token }),
  courses: (token: string) => apiRequest<UniCourse[]>("/uni/courses", { token }),
  links: (token: string) => apiRequest<UniIliasLink[]>("/uni/ilias-links", { token }),
  assignLinks: (token: string, input: AssignUniLinksInput) =>
    apiRequest<UniIliasLink[]>("/uni/ilias-links", { body: input, method: "PUT", token }),
  updateCourse: (token: string, id: string, input: UpdateUniCourseInput) =>
    apiRequest<UniCourse>(`/uni/courses/${id}`, { body: input, method: "PATCH", token }),
  /** The dates from `from` to `to` (at most 62 days) and the ILIAS dates that look like an exam. */
  events: (token: string, from: string, to: string) =>
    apiRequest<UniEventsAnswer>(`/uni/events?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, { token }),
  updateEvent: (token: string, id: string, input: UpdateUniEventInput) =>
    apiRequest<UniEvent>(`/uni/events/${id}`, { body: input, method: "PATCH", token }),
  /** What Heute shows about the semester: the dates of today, the next date and exam, near deadlines. */
  today: (token: string) => apiRequest<UniToday>("/uni/today", { token })
};