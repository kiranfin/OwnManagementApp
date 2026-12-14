import { UniAssignedBy, UniCourse, UniCourseRef, UniEventKind, UniSlot } from "../types";

const KIND_LABEL: Record<UniEventKind, string> = { EXAM: "Prüfung", EXERCISE: "Übung", LECTURE: "Vorlesung", OTHER: "Termin", SEMINAR: "Seminar" };
const KIND_ORDER: UniEventKind[] = ["LECTURE", "EXERCISE", "SEMINAR", "EXAM"];
const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const OBJECT_TYPE: Record<string, string> = { crs: "Kurs", exc: "Übung", grp: "Gruppe", sess: "Sitzung" };
const SESSION_PREFIX = "sess:";

/** The tile of something that has no course yet: a gray question mark. */
export const NO_COURSE_TILE: UniCourseRef = { abbreviation: "?", color: "STONE" };

export const kindLabel = (kind: UniEventKind) => KIND_LABEL[kind];

/** "Vorlesung, Übung, Prüfung" under a course name. */
export function kindsLine(course: Pick<UniCourse, "kinds">): string {
  const kinds = KIND_ORDER.filter((kind) => course.kinds.includes(kind));

  if (kinds.length === 1 && kinds[0] === "EXAM") return "Nur Prüfung in diesem Semester";
  return kinds.length ? kinds.map(kindLabel).join(", ") : "Noch keine Termine";
}

export type Coverage = { label: string; tone: "muted" | "success" | "warning" };

/** How well ILIAS covers the submissions of a course: the line under a course in the Fächer tab. */
export function courseCoverage(course: Pick<UniCourse, "deadlineCount" | "flags" | "noDeadlines">): Coverage {
  if (course.noDeadlines) return { label: "Hat keine Abgaben", tone: "muted" };
  if (course.deadlineCount > 0) return { label: `${course.deadlineCount} ${course.deadlineCount === 1 ? "Abgabe" : "Abgaben"} aus ILIAS`, tone: "success" };
  if (course.flags.includes("NO_DEADLINES_FROM_ILIAS")) return { label: "Keine Abgaben aus ILIAS", tone: "warning" };

  return { label: "Keine Abgaben nötig", tone: "muted" };
}

/** "Mo 15:45" in front of a weekly date. */
export const slotStart = (slot: UniSlot) => `${WEEKDAYS[slot.weekday - 1]} ${slot.startTime}`;

/** "Übung Gruppe 04 bis 15:30, alle 2 Wochen". */
export function slotText(slot: UniSlot): string {
  const kind = slot.groupName ? `${kindLabel(slot.kind)} ${slot.groupName}` : kindLabel(slot.kind);
  return `${kind} bis ${slot.endTime}${slot.everyWeeks === 2 ? ", alle 2 Wochen" : ""}`;
}

/** Courses with an exam that has not ended yet, nearest first. Archived courses are left out. */
export function upcomingExams(courses: UniCourse[], now = new Date()): (UniCourse & { exam: NonNullable<UniCourse["exam"]> })[] {
  return courses
    .filter((course): course is UniCourse & { exam: NonNullable<UniCourse["exam"]> } => !course.archived && course.exam !== null && new Date(course.exam.endAt) >= now)
    .sort((a, b) => new Date(a.exam.startAt).getTime() - new Date(b.exam.startAt).getTime());
}

/** Courses the user should know have no exam: nothing registered in C@MPUS, and no exam date known yet. */
export const coursesWithoutExam = (courses: UniCourse[]) => courses.filter((course) => !course.archived && !course.exam && course.flags.includes("NO_EXAM"));

export type CourseObject = { assignedBy: UniAssignedBy | null; key: string; label: string; objectKey: string | null; summary: string };

const assignedLabel = (assignedBy: UniAssignedBy | null) => (assignedBy === "USER" ? "von dir zugeordnet" : assignedBy === "AUTO" ? "automatisch zugeordnet" : "");

/**
 * The ILIAS objects of a course for its detail page. The many sessions of a seminar are one row without a link, every
 * other object keeps its own row with the way it was assigned.
 */
export function courseObjects(objects: UniCourse["iliasObjects"]): CourseObject[] {
  const sessions = objects.filter((object) => object.objectKey.startsWith(SESSION_PREFIX));
  const rows = objects
    .filter((object) => !object.objectKey.startsWith(SESSION_PREFIX))
    .map((object) => ({
      assignedBy: object.assignedBy,
      key: object.objectKey,
      label: object.label,
      objectKey: object.objectKey,
      summary: [OBJECT_TYPE[object.objectKey.split(":")[0]] ?? "Eintrag", assignedLabel(object.assignedBy)].filter(Boolean).join(", ")
    }));

  if (!sessions.length) return rows;

  const label = sessions.length === 1 ? sessions[0].label : `${sessions.length} Sitzungen aus ILIAS`;
  return [...rows, { assignedBy: sessions[0].assignedBy, key: SESSION_PREFIX, label, objectKey: null, summary: assignedLabel(sessions[0].assignedBy) || "Sitzung" }];
}
