import { UniCourse } from "../types";
import { courseCoverage, courseObjects, coursesWithoutExam, kindsLine, slotStart, slotText, upcomingExams } from "./uniCourses";

function course(overrides: Partial<UniCourse> = {}): UniCourse {
  return {
    abbreviation: "KTA",
    archived: false,
    color: "PLUM",
    deadlineCount: 0,
    exam: null,
    flags: [],
    iliasObjects: [],
    id: "c1",
    kinds: ["LECTURE"],
    noDeadlines: false,
    openDeadlineCount: 0,
    slots: [],
    title: "Komplexitätstheorie",
    ...overrides
  };
}

describe("kindsLine", () => {
  it("lists the kinds in a fixed order", () => {
    expect(kindsLine({ kinds: ["EXAM", "LECTURE", "EXERCISE"] })).toBe("Vorlesung, Übung, Prüfung");
  });

  it("explains a course with only an exam", () => {
    expect(kindsLine({ kinds: ["EXAM"] })).toBe("Nur Prüfung in diesem Semester");
    expect(kindsLine({ kinds: [] })).toBe("Noch keine Termine");
  });
});

describe("courseCoverage", () => {
  it("answers in the order: no submissions, from ILIAS, missing, not needed", () => {
    expect(courseCoverage(course({ noDeadlines: true, deadlineCount: 3 }))).toEqual({ label: "Hat keine Abgaben", tone: "muted" });
    expect(courseCoverage(course({ deadlineCount: 1 }))).toEqual({ label: "1 Abgabe aus ILIAS", tone: "success" });
    expect(courseCoverage(course({ deadlineCount: 4 })).label).toBe("4 Abgaben aus ILIAS");
    expect(courseCoverage(course({ flags: ["NO_DEADLINES_FROM_ILIAS"] }))).toEqual({ label: "Keine Abgaben aus ILIAS", tone: "warning" });
    expect(courseCoverage(course())).toEqual({ label: "Keine Abgaben nötig", tone: "muted" });
  });
});

describe("slots", () => {
  const slot = { endTime: "15:30", everyWeeks: 2 as const, groupName: "Gruppe 04", kind: "EXERCISE" as const, room: "0.124", startTime: "14:00", weekday: 4 };

  it("writes the start and the text of a weekly date", () => {
    expect(slotStart(slot)).toBe("Do 14:00");
    expect(slotText(slot)).toBe("Übung Gruppe 04 bis 15:30, alle 2 Wochen");
    expect(slotText({ ...slot, everyWeeks: 1, groupName: null })).toBe("Übung bis 15:30");
  });
});

describe("exams", () => {
  const now = new Date("2026-12-14T10:00:00Z");
  const exam = (startAt: string) => ({ endAt: startAt, id: "e", location: null, startAt });

  it("keeps courses with a coming exam, nearest first, and drops archived and past ones", () => {
    const list = upcomingExams(
      [
        course({ exam: exam("2027-03-09T15:00:00Z"), id: "late" }),
        course({ exam: exam("2027-03-04T11:00:00Z"), id: "soon" }),
        course({ archived: true, exam: exam("2027-03-01T11:00:00Z"), id: "archived" }),
        course({ exam: exam("2026-12-01T11:00:00Z"), id: "past" }),
        course({ id: "none" })
      ],
      now
    );

    expect(list.map((entry) => entry.id)).toEqual(["soon", "late"]);
  });

  it("names the courses that have no exam", () => {
    expect(coursesWithoutExam([course({ flags: ["NO_EXAM"], id: "a" }), course({ flags: [], id: "b" }), course({ archived: true, flags: ["NO_EXAM"], id: "c" })]).map((entry) => entry.id)).toEqual(["a"]);
  });
});

describe("courseObjects", () => {
  it("folds the sessions into one row without a link", () => {
    const rows = courseObjects([
      { assignedBy: "AUTO", label: "UNIX/Linux [Seminar]", objectKey: "crs:1" },
      { assignedBy: "AUTO", label: "Sitzung 1", objectKey: "sess:1" },
      { assignedBy: "AUTO", label: "Sitzung 2", objectKey: "sess:2" }
    ]);

    expect(rows).toEqual([
      { assignedBy: "AUTO", key: "crs:1", label: "UNIX/Linux [Seminar]", objectKey: "crs:1", summary: "Kurs, automatisch zugeordnet" },
      { assignedBy: "AUTO", key: "sess:", label: "2 Sitzungen aus ILIAS", objectKey: null, summary: "automatisch zugeordnet" }
    ]);
  });

  it("says how an exercise was assigned", () => {
    expect(courseObjects([{ assignedBy: "USER", label: "Übung", objectKey: "exc:5" }])[0].summary).toBe("Übung, von dir zugeordnet");
  });
});
