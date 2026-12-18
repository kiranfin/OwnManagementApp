import { apiRequest } from "./client";
import { UniColor, UniCourse, UniEvent, UniEventsAnswer, UniFeedStatus, UniIliasLink, UniSettings, UniSource, UniToday } from "../types";

export type UpdateUniSettingsInput = Partial<UniSettings>;

/** Which ILIAS objects get which course. `courseId` null with `ignored` false takes them out of their course. */
/** Saving a link and syncing read the university calendars in the backend, which can take longer than a normal call. */
export const UNI_SYNC_TIMEOUT_MS = 25_000;

export type AssignUniLinksInput = { courseId: string | null; ignored: boolean; objectKeys: string[] };

/** What the user may change on a course. The abbreviation has 1 to 4 characters, the title at most 120. */
export type UpdateUniCourseInput = { abbreviation?: string; archived?: boolean; color?: UniColor; noDeadlines?: boolean; title?: string };

/** A course added by hand. Without a color or abbreviation the backend picks them. */
export type CreateUniCourseInput = { abbreviation?: string; color?: UniColor; title: string };

/** An exam added by hand to a course. An empty place is `null`. */
export type CreateUniExamInput = { endAt: string; location: string | null; startAt: string };

/** Promote a date to an exam, hide it, or (for an exam) change its start, end and place. An empty place clears it. */
export type UpdateUniEventInput = { dismissed?: boolean; endAt?: string; kind?: "EXAM"; location?: string | null; startAt?: string };

export const uniApi = {
  feeds: (token: string) => apiRequest<UniFeedStatus[]>("/uni/feeds", { token }),
  /** Saves the link and reads it at once. The backend answers 400 "Das ist kein ... Kalender Link" for a wrong link. */
  saveFeed: (token: string, source: UniSource, url: string) =>
    apiRequest<UniFeedStatus>(`/uni/feeds/${source}`, { body: { url }, method: "PUT", timeoutMs: UNI_SYNC_TIMEOUT_MS, token }),
  removeFeed: (token: string, source: UniSource) => apiRequest<{ success: true }>(`/uni/feeds/${source}`, { method: "DELETE", token }),
  /** Syncs all feeds. 429 inside five minutes after the last sync. */
  syncNow: (token: string) => apiRequest<UniFeedStatus[]>("/uni/sync", { method: "POST", timeoutMs: UNI_SYNC_TIMEOUT_MS, token }),
  settings: (token: string) => apiRequest<UniSettings>("/uni/settings", { token }),
  updateSettings: (token: string, input: UpdateUniSettingsInput) =>
    apiRequest<UniSettings>("/uni/settings", { body: input, method: "PATCH", token }),
  courses: (token: string) => apiRequest<UniCourse[]>("/uni/courses", { token }),
  links: (token: string) => apiRequest<UniIliasLink[]>("/uni/ilias-links", { token }),
  assignLinks: (token: string, input: AssignUniLinksInput) =>
    apiRequest<UniIliasLink[]>("/uni/ilias-links", { body: input, method: "PUT", token }),
  updateCourse: (token: string, id: string, input: UpdateUniCourseInput) =>
    apiRequest<UniCourse>(`/uni/courses/${id}`, { body: input, method: "PATCH", token }),
  createCourse: (token: string, input: CreateUniCourseInput) => apiRequest<UniCourse>("/uni/courses", { body: input, method: "POST", token }),
  /** Adds an exam to a course. The answer is the course with its exam. */
  addExam: (token: string, courseId: string, input: CreateUniExamInput) =>
    apiRequest<UniCourse>(`/uni/courses/${courseId}/exams`, { body: input, method: "POST", token }),
  /** Deletes a course. One that came from C@MPUS is only hidden, so the next sync does not bring it back. */
  removeCourse: (token: string, id: string) => apiRequest<{ success: true }>(`/uni/courses/${id}`, { method: "DELETE", token }),
  /** Folds a course into another one. The answer is the course that stays; the merged one is gone. */
  mergeCourse: (token: string, id: string, intoId: string) =>
    apiRequest<UniCourse>(`/uni/courses/${id}/merge`, { body: { intoId }, method: "POST", token }),
  /** The dates from `from` to `to` (at most 62 days) and the ILIAS dates that look like an exam. */
  events: (token: string, from: string, to: string) =>
    apiRequest<UniEventsAnswer>(`/uni/events?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, { token }),
  updateEvent: (token: string, id: string, input: UpdateUniEventInput) =>
    apiRequest<UniEvent>(`/uni/events/${id}`, { body: input, method: "PATCH", token }),
  /** What Heute shows about the semester: the dates of today, the next date and exam, near deadlines. */
  today: (token: string) => apiRequest<UniToday>("/uni/today", { token })
};