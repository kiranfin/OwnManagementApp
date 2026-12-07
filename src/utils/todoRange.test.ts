import { openTodoCounts } from "./todoRange";

describe("openTodoCounts", () => {
  const now = new Date(2026, 11, 7, 9, 0);

  it("counts open todos and the overdue ones among them", () => {
    const todos = [
      { endAt: null, startAt: "2026-12-06T10:00:00", status: "OPEN" as const },
      { endAt: null, startAt: "2026-12-07T08:00:00", status: "OPEN" as const },
      { endAt: null, startAt: null, status: "OPEN" as const },
      { endAt: null, startAt: "2026-12-05T10:00:00", status: "DONE" as const }
    ];
    expect(openTodoCounts(todos, now)).toEqual({ open: 3, overdue: 1 });
  });

  it("leaves out device calendar entries, they can not be completed here", () => {
    const todos = [{ endAt: null, source: "samsung" as const, startAt: "2026-12-06T10:00:00", status: "OPEN" as const }];
    expect(openTodoCounts(todos, now)).toEqual({ open: 0, overdue: 0 });
  });

  it("does not count a todo over several days as overdue before its last day", () => {
    const todos = [{ endAt: "2026-12-08T18:00:00", startAt: "2026-12-05T10:00:00", status: "OPEN" as const }];
    expect(openTodoCounts(todos, now).overdue).toBe(0);
  });
});
