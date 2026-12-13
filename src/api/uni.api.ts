import { apiRequest } from "./client";
import { UniCourse, UniFeedStatus, UniIliasLink, UniSettings, UniSource } from "../types";

export type UpdateUniSettingsInput = Partial<UniSettings>;

/** Which ILIAS objects get which course. `courseId` null with `ignored` false takes them out of their course. */
export type AssignUniLinksInput = { courseId: string | null; ignored: boolean; objectKeys: string[] };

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
    apiRequest<UniIliasLink[]>("/uni/ilias-links", { body: input, method: "PUT", token })
};
