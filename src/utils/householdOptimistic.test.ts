import { householdDueState } from "../components/household/householdTask";
import { HouseholdTask } from "../types";
import { completedHouseholdTask } from "./householdOptimistic";

const NOW = new Date(2026, 11, 18, 10, 0);
const ME = { displayName: "Kiran", id: "u1" };

const task = (overrides: Partial<HouseholdTask> = {}): HouseholdTask => ({
  assignee: null,
  description: null,
  householdId: null,
  icon: null,
  id: "t1",
  interval: null,
  lastCompletedAt: null,
  lastCompletedBy: null,
  nextDueAt: new Date(2026, 11, 17, 18, 30).toISOString(),
  recurrenceType: "WEEKLY",
  rotate: false,
  shared: false,
  title: "Müll",
  ...overrides
});

describe("completedHouseholdTask", () => {
  it("is done today and due tomorrow at the clock time of the old due date", () => {
    const next = completedHouseholdTask(task(), NOW, ME);

    expect(next.lastCompletedAt).toBe(NOW.toISOString());
    expect(new Date(next.nextDueAt ?? "").getTime()).toBe(new Date(2026, 11, 19, 18, 30).getTime());
    expect(householdDueState(next, NOW).kind).toBe("doneToday");
  });

  it("falls back to the current clock time without a due date", () => {
    const next = completedHouseholdTask(task({ nextDueAt: null }), NOW, ME);
    expect(new Date(next.nextDueAt ?? "").getTime()).toBe(new Date(2026, 11, 19, 10, 0).getTime());
  });

  it("names the user as the one who did a shared routine, not a private one", () => {
    expect(completedHouseholdTask(task({ shared: true }), NOW, ME).lastCompletedBy).toEqual(ME);
    expect(completedHouseholdTask(task(), NOW, ME).lastCompletedBy).toBeNull();
  });
});
