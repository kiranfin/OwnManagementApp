import { NutritionStatsDay } from "../types";
import { dayDot, formatDayTitle, relativeDayLabel, shiftDay, stripDays, todayDay } from "./nutritionDay";

const stats = (kcal: number, goal: number, inGoal: boolean) => ({ goal, inGoal, kcal }) as NutritionStatsDay;

describe("nutritionDay", () => {
  it("writes the local day", () => {
    expect(todayDay(new Date(2026, 11, 9, 23, 30))).toBe("2026-12-09");
    expect(shiftDay("2026-12-01", -1)).toBe("2026-11-30");
  });

  it("ends the strip today", () => {
    const days = stripDays("2026-12-09", "2026-12-09");

    expect(days).toHaveLength(7);
    expect(days[6]).toBe("2026-12-09");
    expect(days[0]).toBe("2026-12-03");
  });

  it("moves the strip back for an older day and forward for a later one", () => {
    expect(stripDays("2026-11-20", "2026-12-09")).toContain("2026-11-20");
    expect(stripDays("2026-12-12", "2026-12-09")[6]).toBe("2026-12-12");
  });

  it("colors the dot by status", () => {
    expect(dayDot(undefined)).toBe("none");
    expect(dayDot(stats(0, 2000, false))).toBe("none");
    expect(dayDot(stats(2000, 2000, true))).toBe("ok");
    expect(dayDot(stats(2400, 2000, false))).toBe("over");
    expect(dayDot(stats(1000, 2000, false))).toBe("none");
  });

  it("labels days", () => {
    expect(formatDayTitle("2026-12-09")).toBe("Mi, 9. Dez.");
    expect(relativeDayLabel("2026-12-09", "2026-12-09")).toBe("Heute");
    expect(relativeDayLabel("2026-12-08", "2026-12-09")).toBe("Gestern");
  });
});
