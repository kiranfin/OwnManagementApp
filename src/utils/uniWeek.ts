import { UniCourseRef, UniEvent, UniToday, UniTodayDeadline } from "../types";
import { addDays, dayDiff, formatClock, formatDayLabel, formatWeekday, isSameDay } from "./todoDates";
import { countdownLabel, widgetState } from "./uni";
import { deadlinesDueToday, eventName } from "./uniToday";

/** At most this many marks per day. More are cut off, like the fixed day height of the Todos calendar. */
export const MAX_WEEK_MARKS = 3;

export type UniWeekMarkKind = "deadline" | "exam" | "lecture";

/** One chip in a day column: a date of a course, a submission or an exam. */
export type UniWeekMark = UniCourseRef & { key: string; kind: UniWeekMarkKind };

export type UniWeekDay = { dayNumber: string; key: string; marks: UniWeekMark[]; past: boolean; today: boolean; weekday: string };

const courseOf = (entry: { abbreviation: string | null; color: UniCourseRef["color"] | null; title: string }): UniCourseRef => ({
  abbreviation: entry.abbreviation ?? entry.title.slice(0, 3).toUpperCase(),
  color: entry.color ?? "STONE"
});

/** Exams first, then the dates of the day (one chip per course and kind), then the submissions due that day. */
function marksOfDay(date: Date, events: UniEvent[], deadlines: UniTodayDeadline[]): UniWeekMark[] {
  const ofDay = events.filter((event) => !event.possibleDeadline && isSameDay(event.startAt, date));
  const exams = ofDay.filter((event) => event.kind === "EXAM").map((event): UniWeekMark => ({ ...courseOf(event), key: `exam:${event.id}`, kind: "exam" }));
  const lectures = ofDay
    .filter((event) => event.kind !== "EXAM")
    .map((event): UniWeekMark => ({ ...courseOf(event), key: `lecture:${event.courseId ?? event.title}`, kind: "lecture" }))
    .filter((mark, index, all) => all.findIndex((other) => other.key === mark.key) === index);
  const due = deadlines.filter((deadline) => isSameDay(deadline.dueAt, date)).map((deadline): UniWeekMark => ({ ...courseOf(deadline), key: `deadline:${deadline.todoId}`, kind: "deadline" }));

  return [...exams, ...lectures, ...due].slice(0, MAX_WEEK_MARKS);
}

/** Monday to Sunday of the week that starts at `weekStart`, each day with its chips. Days before today count as past. */
export function buildUniWeek(events: UniEvent[], deadlines: UniTodayDeadline[], weekStart: Date, now = new Date()): UniWeekDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStart, index);
    const offset = dayDiff(date, now);

    return {
      dayNumber: String(date.getDate()),
      key: String(index),
      marks: marksOfDay(date, events, deadlines),
      past: offset < 0,
      today: offset === 0,
      weekday: formatWeekday(date)
    };
  });
}

/**
 * The one thing the week widgets put under the days. `course` is null for submissions due today (drawn with a flag).
 * `value` is the big number, `when` a countdown for the app, `short` a line without countdown for the homescreen.
 */
export type UniNextUp = { course: UniCourseRef | null; detail: string; short: string; title: string; value: string; when: string };

function dueNextUp(today: UniToday, now: Date): UniNextUp {
  const due = deadlinesDueToday(today.deadlines, now);
  const count = due.length === 1 ? "1 Abgabe" : `${due.length} Abgaben`;

  return {
    course: null,
    detail: due.map((deadline) => [deadline.abbreviation, deadline.title].filter(Boolean).join(" ")).join(", "),
    short: `${count} heute`,
    title: `${count} offen`,
    value: formatClock(due[0].dueAt),
    when: countdownLabel(due[0].dueAt, now)
  };
}

function examNextUp(exam: UniEvent, now: Date): UniNextUp {
  const days = dayDiff(exam.startAt, now);
  const day = `${formatWeekday(exam.startAt)}, ${formatClock(exam.startAt)}`;

  return {
    course: courseOf(exam),
    detail: [formatDayLabel(exam.startAt), formatClock(exam.startAt), exam.location].filter(Boolean).join(", "),
    short: `${exam.abbreviation ?? exam.title}, ${day}`,
    title: exam.title,
    value: days >= 2 ? `${days} Tage` : days === 1 ? "morgen" : formatClock(exam.startAt),
    when: day
  };
}

function eventNextUp(event: UniEvent, now: Date): UniNextUp {
  const days = dayDiff(event.startAt, now);
  const running = new Date(event.startAt).getTime() <= now.getTime();
  const when = days === 0 ? (running ? `läuft bis ${formatClock(event.endAt)}` : countdownLabel(event.startAt, now)) : days === 1 ? "morgen" : formatDayLabel(event.startAt);
  const dayWord = days === 0 ? null : days === 1 ? "Morgen" : formatWeekday(event.startAt);

  return {
    course: courseOf(event),
    detail: [event.location, `bis ${formatClock(event.endAt)}`].filter(Boolean).join(", "),
    short: [dayWord, event.abbreviation ?? event.title, event.location].filter(Boolean).join(", "),
    title: eventName(event),
    value: formatClock(event.startAt),
    when
  };
}

/** What comes next, by the same rules as the widget state: submissions due today, the next exam in the exam phase, else the next date. */
export function uniNextUp(today: UniToday, now = new Date()): UniNextUp | null {
  const state = widgetState(today, now);
  if (state === "deadline") return dueNextUp(today, now);

  const exam = today.upcomingExams[0] ?? today.nextExam;
  if (state === "exam" && exam) return examNextUp(exam, now);
  if (today.nextEvent) return eventNextUp(today.nextEvent, now);

  return exam ? examNextUp(exam, now) : null;
}

/** One row of the homescreen list. `todoId` is set for submissions, which get a round check. */
export type UniAgendaRow = { course: UniCourseRef; detail: string; key: string; time: string; title: string; todoId: string | null };

const dayTag = (value: string) => `${formatWeekday(value)} ${new Date(value).getDate()}.`;

/**
 * The rows under the week on the large homescreen widget: submissions due today, the dates of today that have not
 * ended, then later submissions and the coming exams. The caller cuts the list to what fits.
 */
export function uniAgenda(today: UniToday, now = new Date()): UniAgendaRow[] {
  const dueToday = deadlinesDueToday(today.deadlines, now);
  const later = today.deadlines.filter((deadline) => dayDiff(deadline.dueAt, now) > 0);
  const running = today.todayEvents.filter((event) => event.kind !== "EXAM" && new Date(event.endAt).getTime() > now.getTime());
  const deadlineRow = (deadline: UniTodayDeadline, time: string): UniAgendaRow => ({
    course: courseOf(deadline),
    detail: "Abgabe",
    key: `deadline:${deadline.todoId}`,
    time,
    title: deadline.title,
    todoId: deadline.todoId
  });

  return [
    ...dueToday.map((deadline) => deadlineRow(deadline, formatClock(deadline.dueAt))),
    ...running.map((event) => ({ course: courseOf(event), detail: event.location ?? "", key: `event:${event.id}`, time: formatClock(event.startAt), title: eventName(event), todoId: null })),
    ...later.map((deadline) => deadlineRow(deadline, dayTag(deadline.dueAt))),
    ...today.upcomingExams.map((exam) => ({
      course: courseOf(exam),
      detail: [exam.location, formatClock(exam.startAt)].filter(Boolean).join(", "),
      key: `exam:${exam.id}`,
      time: dayTag(exam.startAt),
      title: `${exam.abbreviation ?? exam.title} Prüfung`,
      todoId: null
    }))
  ];
}
