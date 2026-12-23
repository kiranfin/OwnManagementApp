import { Todo } from "../types";
import { deadlinePill, deadlinesOfCourse, deadlinesOfWeek, deadlineWhen, groupDeadlines, isUniDeadline } from "./uniDeadlines";

// Monday, 14 Dec 2026, 10:00 local time.
const NOW = new Date(2026, 11, 14, 10, 0);
// Months before June belong to the winter semester that ends in 2027.
const at = (month: number, day: number, hour = 23, minute = 59) => new Date(month < 6 ? 2027 : 2026, month - 1, day, hour, minute).toISOString();

function todo(id: string, overrides: Partial<Todo> = {}): Todo {
  return {
    area: "UNI",
    calendarEnabled: false,
    category: null,
    completedAt: null,
    description: null,
    endAt: at(12, 20),
    id,
    priorityLane: "UNI_WORK",
    reminderAt: null,
    startAt: at(12, 20),
    status: "OPEN",
    title: id,
    uniCourseId: "c1",
    ...overrides
  };
}

describe("isUniDeadline", () => {
  it("takes imported and hand made submissions but not other todos or device entries", () => {
    expect(isUniDeadline(todo("a"))).toBe(true);
    expect(isUniDeadline(todo("b", { externalKey: "ilias:123", uniCourseId: null }))).toBe(true);
    expect(isUniDeadline(todo("c", { uniCourseId: null }))).toBe(false);
    expect(isUniDeadline(todo("d", { source: "samsung" }))).toBe(false);
    expect(isUniDeadline(todo("e", { status: "ARCHIVED" }))).toBe(false);
  });

  it("leaves out the todo of an exam, which belongs to a course but is no submission", () => {
    expect(isUniDeadline(todo("x", { externalKey: "exam:campus-1" }))).toBe(false);
  });
});

describe("groupDeadlines", () => {
  it("orders overdue, this week, months, no date and finished", () => {
    const groups = groupDeadlines(
      [
        todo("jan", { endAt: at(1, 24), startAt: at(1, 24) }),
        todo("late", { endAt: at(12, 13), startAt: at(12, 13) }),
        todo("sunday"),
        todo("nodate", { endAt: null, startAt: null }),
        todo("feb", { endAt: at(2, 2), startAt: at(2, 2) }),
        todo("done", { completedAt: at(12, 6), status: "DONE" })
      ],
      NOW
    );

    expect(groups.map((group) => group.label)).toEqual(["Überfällig", "Diese Woche", "Januar 2027", "Februar 2027", "Ohne Frist", "Erledigt"]);
    expect(groups[1].todos.map((entry) => entry.id)).toEqual(["sunday"]);
  });

  it("keeps the order inside a group by due date", () => {
    const groups = groupDeadlines([todo("b", { endAt: at(12, 20), startAt: at(12, 20) }), todo("a", { endAt: at(12, 15), startAt: at(12, 15) })], NOW);

    expect(groups[0].todos.map((entry) => entry.id)).toEqual(["a", "b"]);
  });

  it("shows only the ten latest finished submissions, newest first", () => {
    const finished = Array.from({ length: 12 }, (_, index) => todo(`d${index}`, { completedAt: at(11, index + 1), status: "DONE" }));
    const [group] = groupDeadlines(finished, NOW);

    expect(group.todos).toHaveLength(10);
    expect(group.todos[0].id).toBe("d11");
  });
});

describe("deadlinePill", () => {
  it("is amber within a week and quiet later", () => {
    expect(deadlinePill(todo("a"), NOW)).toEqual({ label: "6 Tage", tone: "warning" });
    expect(deadlinePill(todo("b", { endAt: at(1, 24) }), NOW)).toEqual({ label: "41 Tage", tone: "neutral" });
  });

  it("says erledigt, überfällig or offen", () => {
    expect(deadlinePill(todo("a", { status: "DONE" }), NOW).label).toBe("erledigt");
    expect(deadlinePill(todo("b", { endAt: at(12, 13) }), NOW)).toEqual({ label: "überfällig", tone: "danger" });
    expect(deadlinePill(todo("c", { endAt: null, startAt: null }), NOW).label).toBe("offen");
  });
});

describe("deadlineWhen", () => {
  it("names the day and the clock time", () => {
    expect(deadlineWhen(todo("a"))).toMatch(/^So, 20\. Dez,? 23:59$/);
    expect(deadlineWhen(todo("b", { endAt: null, startAt: null }))).toBe("Ohne Frist");
  });
});

describe("deadlinesOfWeek", () => {
  it("takes the submissions of that week only, in due order", () => {
    const monday = new Date(2026, 11, 14);
    const list = deadlinesOfWeek([todo("next", { endAt: at(12, 21, 0, 0) }), todo("b"), todo("a", { endAt: at(12, 15) })], monday);

    expect(list.map((entry) => entry.id)).toEqual(["a", "b"]);
  });
});

describe("deadlinesOfCourse", () => {
  it("splits one course into open and finished", () => {
    const answer = deadlinesOfCourse([todo("a"), todo("b", { status: "DONE" }), todo("c", { uniCourseId: "c2" }), todo("exam", { externalKey: "exam:campus-1" })], "c1");

    expect(answer.open.map((entry) => entry.id)).toEqual(["a"]);
    expect(answer.done.map((entry) => entry.id)).toEqual(["b"]);
  });
});
