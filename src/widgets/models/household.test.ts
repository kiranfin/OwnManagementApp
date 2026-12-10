import { HouseholdTask } from "../../types";
import { barLine, buildHouseholdView, dueCountLine, dueLabel, okLine } from "./household";

const NOW = new Date(2026, 11, 7, 10, 0, 0);

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
});
afterEach(() => jest.useRealTimers());

function task(id: string, daysFromToday: number, patch: Partial<HouseholdTask> = {}): HouseholdTask {
  const due = new Date(2026, 11, 7 + daysFromToday, 18, 0, 0);
  return {
    assignee: null,
    description: null,
    householdId: null,
    icon: null,
    id,
    interval: null,
    lastCompletedAt: null,
    lastCompletedBy: null,
    nextDueAt: due.toISOString(),
    recurrenceType: "WEEKLY",
    rotate: false,
    shared: false,
    title: id,
    ...patch
  };
}

describe("dueLabel", () => {
  it("names overdue, today, tomorrow, a weekday and far away", () => {
    expect(dueLabel(task("a", -2))).toBe("2 Tage drüber");
    expect(dueLabel(task("b", 0))).toBe("Heute");
    expect(dueLabel(task("c", 1))).toBe("Morgen");
    expect(dueLabel(task("d", 3))).toBe("Do");
    expect(dueLabel(task("e", 12))).toBe("in 12 Tagen");
  });
});

describe("buildHouseholdView for a household", () => {
  const lea = { displayName: "Lea", id: "u2" };
  const me = { displayName: "Kiran", id: "u1" };

  it("leaves out routines that are assigned to the other person", () => {
    const tasks = [task("Bad", 0, { assignee: lea }), task("Müll", 0, { assignee: me }), task("Pflanzen", 1)];
    const view = buildHouseholdView(tasks, "u1");
    expect(view.rows.map((row) => row.title)).toEqual(["Müll", "Pflanzen"]);
    expect(view.total).toBe(2);
  });
});

describe("buildHouseholdView", () => {
  const tasks = [task("Pflanzen", 1, { icon: "sprout" }), task("Bad", -2), task("Müll", 0, { icon: "trash-2" }), task("Staub", 3)];

  it("sorts overdue first and counts what is ok", () => {
    const view = buildHouseholdView(tasks, "u1");
    expect(view.rows.map((row) => row.title)).toEqual(["Bad", "Müll", "Pflanzen", "Staub"]);
    expect(view.dueCount).toBe(2);
    expect(view.ok).toBe(2);
    expect(okLine(view)).toBe("2 von 4 ok");
  });

  it("colors the due labels and maps icons", () => {
    const [bad, muell, pflanzen] = buildHouseholdView(tasks, "u1").rows;
    expect([bad.tone, muell.tone, pflanzen.tone]).toEqual(["red", "amber", "plain"]);
    expect([bad.icon, muell.icon, pflanzen.icon]).toEqual(["home", "trash", "leaf"]);
    expect(bad.due).toBe(true);
    expect(pflanzen.due).toBe(false);
  });

  it("says when everything is fine", () => {
    expect(okLine(buildHouseholdView([task("a", 2)], "u1"))).toBe("Alles ok");
  });
});

describe("dueCountLine", () => {
  it("counts the due routines, says when all are fine and names the module without routines", () => {
    expect(dueCountLine(buildHouseholdView([task("Bad", -2), task("Müll", 0), task("Staub", 3)], "u1"))).toBe("2 fällig");
    expect(dueCountLine(buildHouseholdView([task("Staub", 3)], "u1"))).toBe("Alles ok");
    expect(dueCountLine(buildHouseholdView([], "u1"))).toBe("Haushalt");
  });
});

describe("barLine", () => {
  it("adds how many other routines are due", () => {
    expect(barLine(buildHouseholdView([task("Bad", -2), task("Müll", 0)], "u1"))).toBe("2 Tage drüber, noch 1 fällig");
  });

  it("is just the label when only one is due or none", () => {
    expect(barLine(buildHouseholdView([task("Bad", -2), task("Müll", 4)], "u1"))).toBe("2 Tage drüber");
    expect(barLine(buildHouseholdView([], "u1"))).toBe("");
  });
});
