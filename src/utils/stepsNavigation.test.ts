import { stepsSwipeTarget } from "./stepsNavigation";

describe("stepsSwipeTarget", () => {
  it("steps by one day, one week or one month", () => {
    expect(stepsSwipeTarget("2026-12-10", "day", -1, "2026-12-18")).toBe("2026-12-09");
    expect(stepsSwipeTarget("2026-12-10", "week", -1, "2026-12-18")).toBe("2026-12-03");
    expect(stepsSwipeTarget("2026-12-10", "month", -1, "2026-12-18")).toBe("2026-11-30");
  });

  it("goes to the first day of the next month", () => {
    expect(stepsSwipeTarget("2026-10-10", "month", 1, "2026-12-18")).toBe("2026-11-01");
  });

  it("does not go beyond today", () => {
    expect(stepsSwipeTarget("2026-12-18", "day", 1, "2026-12-18")).toBeNull();
    expect(stepsSwipeTarget("2026-12-10", "month", 1, "2026-12-18")).toBeNull();
  });
});
