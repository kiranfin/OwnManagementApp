import { UniEvent, UniToday, UniTodayDeadline } from "../types";
import { buildUniWeek, MAX_WEEK_MARKS, uniAgenda, uniNextUp } from "./uniWeek";

// Monday, 14 Dec 2026, 9:40 local time.
const NOW = new Date(2026, 11, 14, 9, 40);
const WEEK_START = new Date(2026, 11, 14);
const at = (day: number, hour: number, minute = 0, month = 11) => new Date(2026, month, day, hour, minute).toISOString();

function event(id: string, abbreviation: string, startAt: string, overrides: Partial<UniEvent> = {}): UniEvent {
  return {
    abbreviation,
    color: "BLUE",
    courseId: abbreviation,
    endAt: new Date(new Date(startAt).getTime() + 90 * 60_000).toISOString(),
    groupName: null,
    id,
    kind: "LECTURE",
    location: "V 38.04",
    possibleDeadline: false,
    source: "CAMPUS",
    startAt,
    title: abbreviation,
    topic: null,
    ...overrides
  };
}

const deadline = (todoId: string, dueAt: string, abbreviation = "KTA"): UniTodayDeadline => ({ abbreviation, color: "PLUM", courseId: "c1", dueAt, sourceMissingAt: null, title: todoId, todoId });

function todayOf(overrides: Partial<UniToday> = {}): UniToday {
  return { deadlines: [], nextEvent: null, nextExam: null, openAssignments: 0, status: { failing: false, feeds: 2, lastSuccessAt: null }, todayEvents: [], upcomingExams: [], ...overrides };
}

describe("buildUniWeek", () => {
  it("puts dates, submissions and exams on their day and marks today and past days", () => {
    const events = [event("a", "ASE", at(14, 11, 30)), event("k", "KTA", at(16, 15, 45)), event("x", "FSB", at(18, 16), { kind: "EXAM" })];
    const week = buildUniWeek(events, [deadline("Blatt 4", at(20, 23, 59))], WEEK_START, new Date(2026, 11, 16, 8));

    expect(week.map((day) => day.weekday)).toEqual(["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]);
    expect(week[0]).toMatchObject({ dayNumber: "14", past: true, today: false });
    expect(week[2]).toMatchObject({ past: false, today: true });
    expect(week[2].marks).toEqual([{ abbreviation: "KTA", color: "BLUE", key: "lecture:KTA", kind: "lecture" }]);
    expect(week[4].marks[0].kind).toBe("exam");
    expect(week[6].marks).toEqual([{ abbreviation: "KTA", color: "PLUM", key: "deadline:Blatt 4", kind: "deadline" }]);
  });

  it("shows one chip per course and kind, exams first, and cuts the day off after three", () => {
    const events = [
      event("l1", "KTA", at(14, 9)),
      event("l2", "KTA", at(14, 11)),
      event("l3", "ASE", at(14, 13)),
      event("l4", "LIN", at(14, 15)),
      event("x", "FSB", at(14, 17), { kind: "EXAM" })
    ];
    const marks = buildUniWeek(events, [], WEEK_START, NOW)[0].marks;

    expect(marks).toHaveLength(MAX_WEEK_MARKS);
    expect(marks.map((mark) => `${mark.kind} ${mark.abbreviation}`)).toEqual(["exam FSB", "lecture KTA", "lecture ASE"]);
  });

  it("leaves out ILIAS entries that only might be a deadline", () => {
    const week = buildUniWeek([event("p", "MIT", at(15, 10), { possibleDeadline: true })], [], WEEK_START, NOW);

    expect(week[1].marks).toEqual([]);
  });
});

describe("uniNextUp", () => {
  it("names the next lecture with a countdown on a lecture day", () => {
    const next = event("a", "ASE", at(14, 11, 30));

    expect(uniNextUp(todayOf({ nextEvent: next, todayEvents: [next] }), NOW)).toEqual({
      course: { abbreviation: "ASE", color: "BLUE" },
      detail: "V 38.04, bis 13:00",
      short: "ASE, V 38.04",
      title: "ASE Vorlesung",
      value: "11:30",
      when: "in 1 Std. 50 Min."
    });
  });

  it("puts the submissions due today first, with a flag instead of a course", () => {
    const now = new Date(2026, 11, 20, 14, 59);
    const next = uniNextUp(todayOf({ deadlines: [deadline("Blatt 4", at(20, 23, 59)), deadline("Übungsblatt 4", at(20, 23, 59), "ASE")] }), now);

    expect(next).toMatchObject({ course: null, detail: "KTA Blatt 4, ASE Übungsblatt 4", short: "2 Abgaben heute", title: "2 Abgaben offen", value: "23:59", when: "noch 9 Std." });
  });

  it("counts the days to the next exam in the exam phase", () => {
    const now = new Date(2027, 2, 1, 9, 40);
    const exam = event("x", "FSB", new Date(2027, 2, 3, 16).toISOString(), { kind: "EXAM", location: "V 57.03", title: "Formale Sprachen und Berechenbarkeit" });

    expect(uniNextUp(todayOf({ nextExam: exam, upcomingExams: [exam] }), now)).toMatchObject({ short: "FSB, Mi, 16:00", title: "Formale Sprachen und Berechenbarkeit", value: "2 Tage" });
  });

  it("says which day a later date is on", () => {
    const next = event("o", "OPT", at(15, 9, 45), { location: "V 9.12" });

    expect(uniNextUp(todayOf({ nextEvent: next }), NOW)).toMatchObject({ short: "Morgen, OPT, V 9.12", when: "morgen" });
  });

  it("is null when nothing is coming", () => {
    expect(uniNextUp(todayOf(), NOW)).toBeNull();
  });
});

describe("uniAgenda", () => {
  it("lists today's submissions, the dates that have not ended, later submissions and exams", () => {
    const done = event("early", "LIN", at(14, 8));
    const later = event("a", "ASE", at(14, 11, 30));
    const exam = event("x", "FSB", new Date(2027, 2, 3, 16).toISOString(), { kind: "EXAM", location: "V 57.03" });
    const rows = uniAgenda(
      todayOf({ deadlines: [deadline("Blatt 3", at(14, 23, 59)), deadline("Blatt 4", at(20, 23, 59))], todayEvents: [done, later], upcomingExams: [exam] }),
      new Date(2026, 11, 14, 10)
    );

    expect(rows.map((row) => [row.time, row.title, row.todoId])).toEqual([
      ["23:59", "Blatt 3", "Blatt 3"],
      ["11:30", "ASE Vorlesung", null],
      ["So 20.", "Blatt 4", "Blatt 4"],
      ["Mi 3.", "FSB Prüfung", null]
    ]);
  });
});
