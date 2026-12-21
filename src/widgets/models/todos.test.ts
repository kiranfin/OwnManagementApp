import { Todo } from "../../types";
import { calendarWeeks, chipsThatFit, weeksThatFit, chipTone, countLine, nextTodo, nextTodoLine, overdueLabel, todayCounts, todayTodos } from "./todos";

// Monday 7 December 2026, noon.
const NOW = new Date(2026, 11, 7, 12, 0);

function todo(id: string, startAt: string | null, patch: Partial<Todo> = {}): Todo {
  return {
    area: "PERSONAL",
    calendarEnabled: false,
    category: null,
    completedAt: null,
    description: null,
    endAt: null,
    id,
    priorityLane: "MAIN",
    reminderAt: null,
    startAt,
    status: "OPEN",
    title: id,
    ...patch
  };
}

const at = (day: number, hour = 9, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();

describe("todayTodos", () => {
  const todos = [
    todo("later", at(7, 16)),
    todo("overdue", at(6, 10)),
    todo("morning", at(7, 8)),
    todo("tomorrow", at(8)),
    todo("done", at(7), { status: "DONE" }),
    todo("calendar", at(7), { source: "samsung" }),
    todo("undated", null)
  ];

  it("lists overdue first, then today by time, and drops done, calendar and undated todos", () => {
    expect(todayTodos(todos, NOW).map((entry) => entry.id)).toEqual(["overdue", "morning", "later"]);
  });

  it("counts open and overdue", () => {
    expect(todayCounts(todos, NOW)).toEqual({ open: 3, overdue: 1 });
    expect(countLine({ open: 3, overdue: 1 })).toBe("3 offen, 1 drüber");
    expect(countLine({ open: 2, overdue: 0 })).toBe("2 offen");
  });
});

describe("overdueLabel", () => {
  it("uses singular and plural", () => {
    expect(overdueLabel(todo("a", at(6)), NOW)).toBe("1 Tag drüber");
    expect(overdueLabel(todo("b", at(4)), NOW)).toBe("3 Tage drüber");
  });
});

describe("nextTodo", () => {
  it("skips overdue and todos that already started", () => {
    const todos = [todo("overdue", at(6)), todo("past", at(7, 8)), todo("next", at(7, 14, 30)), todo("last", at(7, 18))];
    const next = nextTodo(todos, NOW);
    expect(next?.id).toBe("next");
    expect(nextTodoLine(todos[2], 1)).toBe("Heute, 14:30, danach 1 weitere");
  });

  it("falls back to the first open todo of today and to null", () => {
    expect(nextTodo([todo("past", at(7, 8))], NOW)?.id).toBe("past");
    expect(nextTodo([], NOW)).toBeNull();
  });
});

describe("calendarWeeks", () => {
  it("starts on Monday, marks today and the weekend", () => {
    const [week] = calendarWeeks([], 2, 152, NOW);
    expect(week[0].number).toBe(7);
    expect(week[0].isToday).toBe(true);
    expect(week[1].isToday).toBe(false);
    expect(week[5].weekend).toBe("sat");
    expect(week[6].weekend).toBe("sun");
  });

  it("returns the asked number of weeks", () => {
    expect(calendarWeeks([], 1, 120, NOW)).toHaveLength(1);
    expect(calendarWeeks([], 2, 152, NOW)).toHaveLength(2);
    const four = calendarWeeks([], 4, 100, NOW);
    expect(four).toHaveLength(4);
    expect(four[3][0].number).toBe(28);
  });

  it("fits 2 weeks on three rows, 3 on four and 4 on five rows", () => {
    // Heights about 300, 404 and 508dp minus the heading and weekday labels.
    expect(weeksThatFit(300 - 88)).toBe(2);
    expect(weeksThatFit(404 - 88)).toBe(3);
    expect(weeksThatFit(508 - 88)).toBe(4);
    expect(weeksThatFit(900)).toBe(4);
    expect(weeksThatFit(150)).toBe(2);
  });

  it("cuts chips off at the row height without a +n marker", () => {
    const many = Array.from({ length: 10 }, (_, index) => todo(`t${index}`, at(7, 8 + index)));
    const [week] = calendarWeeks(many, 1, 120, NOW);
    expect(week[0].chips).toHaveLength(chipsThatFit(120));
    expect(chipsThatFit(120)).toBe(5);
  });

  it("shows a todo over several days on each of its days", () => {
    const trip = todo("trip", at(8), { endAt: at(10, 18) });
    const [week] = calendarWeeks([trip], 1, 120, NOW);
    expect(week.map((day) => day.chips.length)).toEqual([0, 1, 1, 1, 0, 0, 0]);
  });
});

describe("chipTone", () => {
  it("follows the lane and marks calendar entries as stone", () => {
    expect(chipTone(todo("a", null, { priorityLane: "MAIN" }))).toBe("accent");
    expect(chipTone(todo("b", null, { priorityLane: "SIDE" }))).toBe("amber");
    expect(chipTone(todo("c", null, { priorityLane: "UNI_WORK" }))).toBe("green");
    expect(chipTone(todo("d", null, { source: "samsung" }))).toBe("stone");
  });
});

describe("Tischtennis matches", () => {
  const match = todo("match", at(7, 19), { color: "PLUM", source: "tischtennis" });

  it("show in the calendar weeks in their team tone", () => {
    expect(calendarWeeks([match], 1, 95, NOW)[0][0].chips).toEqual([{ id: "match", title: "match", tone: "plum" }]);
  });

  it("are not in today's list", () => {
    expect(todayTodos([match], NOW)).toEqual([]);
  });
});
