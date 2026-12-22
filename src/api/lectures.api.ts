import { LectureDate, LecturesView, StudyMode } from "../types";
import { apiRequest } from "./client";

/** Syncing and connecting make the backend read the Study server, which can take longer than a normal call. */
const STUDY_TIMEOUT_MS = 20_000;

export type ConnectStudyInput = { key: string; url: string };

/** `courseId` null means "belongs to no course". */
export type UpdateStudySubjectInput = { courseId?: string | null; mode?: StudyMode };

/** `uid` null removes the pin, then the lecture is counted onto the dates again. */
export type PinLectureInput = { carries: boolean; uid: string | null };

export const lecturesApi = {
  view: (token: string) => apiRequest<LecturesView>("/lectures", { token }),
  /** Asks Study for news and answers with the page. Study being down is no error, the page says so. */
  sync: (token: string) => apiRequest<LecturesView>("/lectures/sync", { method: "POST", timeoutMs: STUDY_TIMEOUT_MS, token }),
  connect: (token: string, input: ConnectStudyInput) =>
    apiRequest<LecturesView>("/lectures/connection", { body: input, method: "PUT", timeoutMs: STUDY_TIMEOUT_MS, token }),
  disconnect: (token: string) => apiRequest<LecturesView>("/lectures/connection", { method: "DELETE", token }),
  updateSubject: (token: string, id: string, input: UpdateStudySubjectInput) =>
    apiRequest<LecturesView>(`/lectures/subjects/${id}`, { body: input, method: "PATCH", token }),
  dates: (token: string, subjectId: string) => apiRequest<LectureDate[]>(`/lectures/subjects/${subjectId}/dates`, { token }),
  pin: (token: string, lectureId: string, input: PinLectureInput) =>
    apiRequest<LecturesView>(`/lectures/items/${lectureId}/pin`, { body: input, method: "PATCH", token })
};
