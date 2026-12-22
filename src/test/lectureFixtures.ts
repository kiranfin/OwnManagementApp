import { Lecture, LectureSlot, LectureSubject, LecturesView } from "../types";

/** Local time, so the tests say the same in every time zone. */
export const at = (year: number, month: number, day: number, hour = 10, minute = 0) => new Date(year, month - 1, day, hour, minute);

export function lecture(number: number, over: Partial<Lecture> = {}): Lecture {
  return {
    carries: false,
    dated: false,
    id: `l${number}`,
    number,
    pinned: false,
    position: 0,
    readAt: null,
    readingMinutes: 12,
    remoteId: `ase-v${number}`,
    title: `Thema ${number}`,
    ...over
  };
}

/** A date of 90 minutes starting at `start`. */
export function slot(start: Date, held: Lecture | null): LectureSlot {
  return { endAt: new Date(start.getTime() + 90 * 60_000).toISOString(), key: `${start.toISOString()}:${held?.id ?? "-"}`, lecture: held, startAt: start.toISOString() };
}

export function subject(over: Partial<LectureSubject> = {}): LectureSubject {
  return {
    course: { abbreviation: "ASE", color: "BLUE", id: "c1", title: "Advanced Software Engineering" },
    examAt: null,
    id: "s1",
    mode: "DATES",
    needsLink: false,
    remoteId: "ase",
    slots: [],
    title: "Advanced Software Engineering",
    undated: [],
    ...over
  };
}

export function lecturesView(subjects: LectureSubject[], connection: Partial<NonNullable<LecturesView["connection"]>> = {}): LecturesView {
  return {
    connection: { hasProgress: true, host: "study.example.de", lastError: null, lastSuccessAt: new Date().toISOString(), ...connection },
    courses: subjects.flatMap((entry) => (entry.course ? [entry.course] : [])),
    subjects
  };
}
