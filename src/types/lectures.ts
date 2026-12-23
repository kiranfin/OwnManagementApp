/** Vorlesungen module: the answers of `/api/lectures`. Times are ISO strings, what counts as open is worked out on the phone. */

import type { UniColor } from "./uni";

export type StudyErrorCode = "invalid" | "outdated" | "rate_limited" | "unauthorized" | "unreachable";

/** `DATES`: the lectures of the subject sit on the dates of its course. `UNDATED`: only "read x of y". */
export type StudyMode = "DATES" | "UNDATED";

export type Lecture = {
  /** Whether the following lectures move along with the pin, false without a pin. */
  carries: boolean;
  /** The day comes from Study, a pin would have no effect. */
  dated: boolean;
  id: string;
  number: number;
  pinned: boolean;
  /** Reading position, 0 to 1. */
  position: number;
  readAt: string | null;
  /** Null while Study has no summary to read. */
  readingMinutes: number | null;
  /** Id of the lecture in Study, to open it there. */
  remoteId: string;
  title: string;
};

export type LectureCourse = { abbreviation: string; color: UniColor; id: string; title: string };

/** A lecture date. `lecture` is null while Study has none for it, `endAt` is null when only the day is known. */
export type LectureSlot = { endAt: string | null; key: string; lecture: Lecture | null; startAt: string };

export type LectureSubject = {
  course: LectureCourse | null;
  examAt: string | null;
  id: string;
  mode: StudyMode;
  needsLink: boolean;
  remoteId: string;
  slots: LectureSlot[];
  title: string;
  /** Lectures without a date: all of an `UNDATED` subject, otherwise the ones no date was left for. */
  undated: Lecture[];
};

export type LectureConnection = {
  /** False until the Study app reported its reading state for the first time. */
  hasProgress: boolean;
  host: string;
  lastError: { code: StudyErrorCode; message: string } | null;
  lastSuccessAt: string | null;
};

export type LecturesView = {
  connection: LectureConnection | null;
  courses: LectureCourse[];
  subjects: LectureSubject[];
};

/** A lecture date of a course, to move a lecture through them. */
export type LectureDate = { endAt: string; startAt: string; uid: string };
