import { UniEvent, UniToday, UniTodayDeadline } from "../types";
import { countdownLabel } from "./uni";
import { dayDiff, formatClock, formatDayLabel, isSameDay } from "./todoDates";
import { kindLabel } from "./uniCourses";

const MAX_THEN = 2;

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

/** "Danach KTA 15:45 und UNIX/Linux 17:30": the dates of today after the next one. Null when nothing follows. */
export function thenLine(today: Pick<UniToday, "nextEvent" | "todayEvents">): string | null {
  const next = today.nextEvent;
  if (!next) return null;

  const later = today.todayEvents.filter((event) => new Date(event.startAt).getTime() > new Date(next.startAt).getTime()).slice(0, MAX_THEN);
  if (!later.length) return null;

  return `Danach ${later.map((event) => `${event.abbreviation ?? event.title} ${formatClock(event.startAt)}`).join(" und ")}`;
}

/** "in 1 Std. 50 Min." before a date, "läuft bis 13:00" while it runs. */
export function startsLine(event: Pick<UniEvent, "endAt" | "location" | "startAt">, now = new Date()): string {
  const running = new Date(event.startAt).getTime() <= now.getTime();
  const when = running ? `läuft bis ${formatClock(event.endAt)}` : countdownLabel(event.startAt, now);

  return [event.location, when].filter(Boolean).join(", ");
}

/** "Nächste Prüfung: FSB in 79 Tagen". Null without a coming exam. */
export function examLine(exam: UniEvent | null, now = new Date()): string | null {
  if (!exam) return null;

  const days = dayDiff(exam.startAt, now);
  const when = days <= 0 ? "heute" : days === 1 ? "morgen" : `in ${days} Tagen`;

  return `Nächste Prüfung: ${exam.abbreviation ?? exam.title} ${when}`;
}

/** "Morgen ASE Vorlesung 11:30, V 38.04" under the deadlines of the day. Null when the next date is not tomorrow or later today. */
export function tomorrowLine(next: UniEvent | null, now = new Date()): string | null {
  if (!next) return null;

  const days = dayDiff(next.startAt, now);
  if (days < 0 || days > 1) return null;

  return [`${days === 0 ? "Heute" : "Morgen"} ${eventName(next)} ${formatClock(next.startAt)}`, next.location].filter(Boolean).join(", ");
}
