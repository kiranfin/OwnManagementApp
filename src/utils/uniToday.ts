import { UniEvent, UniToday, UniTodayDeadline } from "../types";
import { formatDayLabel, isSameDay } from "./todoDates";
import { kindLabel } from "./uniCourses";

/** "ASE Vorlesung": the course and the kind of a date, the way the widget names it. */
export const eventName = (event: Pick<UniEvent, "abbreviation" | "kind" | "title">) => `${event.abbreviation ?? event.title} ${kindLabel(event.kind)}`;

/** The submissions that are due today, nearest first. */
export const deadlinesDueToday = (deadlines: UniTodayDeadline[], now = new Date()) =>
  deadlines.filter((deadline) => isSameDay(deadline.dueAt, now)).sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());

/** The right side of the widget header for each face: how many dates, submissions or exams the face is about. */
export function todayHeadline(state: "deadline" | "exam" | "lecture" | "quiet", today: UniToday, now = new Date()): string {
  if (state === "lecture") return today.todayEvents.length === 1 ? "1 Termin heute" : `${today.todayEvents.length} Termine heute`;

  if (state === "deadline") {
    const count = deadlinesDueToday(today.deadlines, now).length;
    return count === 1 ? "1 Abgabe heute" : `${count} Abgaben heute`;
  }

  if (state === "exam") return today.upcomingExams.length === 1 ? "1 Prüfung" : `${today.upcomingExams.length} Prüfungen`;

  return today.nextEvent ? formatDayLabel(today.nextEvent.startAt) : "";
}
