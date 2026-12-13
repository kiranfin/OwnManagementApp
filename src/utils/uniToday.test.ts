import { UniEvent, UniToday, UniTodayDeadline } from "../types";
import { deadlinesDueToday, eventName, examLine, startsLine, thenLine, todayHeadline, tomorrowLine } from "./uniToday";

// Monday, 14 Dec 2026, 10:00 local time.
const NOW = new Date(2026, 11, 14, 10, 0);
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();

function event(id: string, abbreviation: string, startAt: string, overrides: Partial<UniEvent> = {}): UniEvent {
  return {
    abbreviation,
    color: "BLUE",
    courseId: id,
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

const deadline = (todoId: string, dueAt: string): UniTodayDeadline => ({ abbreviation: "KTA", color: "PLUM", courseId: "c1", dueAt, sourceMissingAt: null, title: todoId, todoId });

function todayOf(overrides: Partial<UniToday> = {}): UniToday {
  return { deadlines: [], nextEvent: null, nextExam: null, openAssignments: 0, status: { failing: false, feeds: 2, lastSuccessAt: null }, todayEvents: [], upcomingExams: [], ...overrides };
}

describe("eventName", () => {
  it("joins the course and the kind", () => {
    expect(eventName(event("e", "ASE", at(14, 11, 30)))).toBe("ASE Vorlesung");
  });
});

describe("deadlinesDueToday", () => {
  it("keeps today's submissions, earliest first", () => {
    const list = deadlinesDueToday([deadline("late", at(14, 23, 59)), deadline("tomorrow", at(15, 12)), deadline("early", at(14, 12))], NOW);

    expect(list.map((entry) => entry.todoId)).toEqual(["early", "late"]);
  });
});

describe("todayHeadline", () => {
  it("counts what the face is about", () => {
    const lessons = [event("a", "ASE", at(14, 11, 30)), event("b", "KTA", at(14, 15, 45))];

    expect(todayHeadline("lecture", todayOf({ todayEvents: lessons }), NOW)).toBe("2 Termine heute");
    expect(todayHeadline("lecture", todayOf({ todayEvents: [lessons[0]] }), NOW)).toBe("1 Termin heute");
    expect(todayHeadline("deadline", todayOf({ deadlines: [deadline("a", at(14, 23, 59))] }), NOW)).toBe("1 Abgabe heute");
    expect(todayHeadline("exam", todayOf({ upcomingExams: lessons }), NOW)).toBe("2 Prüfungen");
  });
});

describe("thenLine", () => {
  it("names the dates after the next one, at most two", () => {
    const events = [event("a", "ASE", at(14, 11, 30)), event("b", "KTA", at(14, 15, 45)), event("c", "LIN", at(14, 17, 30)), event("d", "MIT", at(14, 19))];

    expect(thenLine({ nextEvent: events[0], todayEvents: events })).toBe("Danach KTA 15:45 und LIN 17:30");
  });

  it("says nothing when nothing follows", () => {
    const only = event("a", "ASE", at(14, 11, 30));

    expect(thenLine({ nextEvent: only, todayEvents: [only] })).toBeNull();
    expect(thenLine({ nextEvent: null, todayEvents: [] })).toBeNull();
  });
});

describe("startsLine", () => {
  it("counts down before the date and says until when while it runs", () => {
    const lecture = event("a", "ASE", at(14, 11, 30));

    expect(startsLine(lecture, NOW)).toBe("V 38.04, in 1 Std. 30 Min.");
    expect(startsLine(lecture, new Date(2026, 11, 14, 12, 0))).toBe("V 38.04, läuft bis 13:00");
  });
});

describe("examLine", () => {
  it("says in how many days the next exam is", () => {
    expect(examLine(event("e", "FSB", new Date(2027, 2, 3, 16).toISOString(), { kind: "EXAM" }), NOW)).toBe("Nächste Prüfung: FSB in 79 Tagen");
    expect(examLine(null, NOW)).toBeNull();
  });
});

describe("tomorrowLine", () => {
  it("names tomorrow's date with its room, and nothing for later days", () => {
    expect(tomorrowLine(event("a", "ASE", at(15, 11, 30)), NOW)).toBe("Morgen ASE Vorlesung 11:30, V 38.04");
    expect(tomorrowLine(event("a", "ASE", at(17, 11, 30)), NOW)).toBeNull();
    expect(tomorrowLine(null, NOW)).toBeNull();
  });
});
