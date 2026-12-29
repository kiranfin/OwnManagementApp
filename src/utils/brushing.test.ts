import { BrushingSession } from "../types";
import {
  barShare,
  brushingDay,
  brushingSlot,
  brushingStreak,
  brushingToday,
  brushingTotals,
  formatDuration,
  hasRecentBrushing,
  historyRange,
  longestStreak,
  manualStart,
  modeName,
  pressureSplit,
  sessionsByDay
} from "./brushing";

const session = (day: string, hour = 7, patch: Partial<BrushingSession> = {}): BrushingSession => ({
  avgPressureMn: null,
  batteryEnd: null,
  clientId: `${day}-${hour}`,
  day,
  durationSec: 120,
  highPressureSec: null,
  id: `${day}-${hour}`,
  lowPressureSec: null,
  maxPressureMn: null,
  mode: null,
  source: "MANUAL",
  startedAt: `${day}T${String(hour).padStart(2, "0")}:00:00.000Z`,
  ...patch
});

describe("day rule", () => {
  it("counts everything before 05:00 for the day before", () => {
    expect(brushingDay(new Date(2026, 11, 28, 4, 59))).toBe("2026-12-27");
    expect(brushingDay(new Date(2026, 11, 28, 5, 0))).toBe("2026-12-28");
    expect(brushingDay(new Date(2027, 0, 1, 0, 0))).toBe("2026-12-31");
    expect(brushingToday(new Date(2026, 2, 29, 3, 30))).toBe("2026-03-28");
  });

  it("puts a typed time before 05:00 into the following night", () => {
    expect(manualStart("2026-12-31", 30)).toEqual(new Date(2027, 0, 1, 0, 30));
    expect(manualStart("2026-12-31", 22 * 60 + 45)).toEqual(new Date(2026, 11, 31, 22, 45));
    expect(brushingDay(manualStart("2026-12-31", 4 * 60))).toBe("2026-12-31");
  });

  it("names the part of the day", () => {
    expect(brushingSlot(new Date(2026, 11, 28, 7, 12))).toBe("Morgens");
    expect(brushingSlot(new Date(2026, 11, 28, 13, 0))).toBe("Mittags");
    expect(brushingSlot(new Date(2026, 11, 28, 22, 41))).toBe("Abends");
    expect(brushingSlot(new Date(2026, 11, 29, 1, 0))).toBe("Abends");
  });
});

describe("streaks", () => {
  const byDay = sessionsByDay([session("2026-12-25"), session("2026-12-26", 7), session("2026-12-26", 20), session("2026-12-27", 7), session("2026-12-27", 20), session("2026-12-28")]);

  it("does not break while today is still open", () => {
    expect(brushingStreak(byDay, 2, "2026-12-28")).toBe(2);
    expect(brushingStreak(byDay, 1, "2026-12-28")).toBe(4);
  });

  it("finds the longest run of complete days", () => {
    expect(longestStreak(byDay, 2, ["2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28"])).toBe(2);
  });

  it("keeps the brushings of a day in order", () => {
    expect(sessionsByDay([session("2026-12-28", 20), session("2026-12-28", 7)]).get("2026-12-28")?.map((entry) => entry.id)).toEqual(["2026-12-28-7", "2026-12-28-20"]);
  });
});

describe("values of a brushing", () => {
  it("formats and sums durations", () => {
    expect(formatDuration(98)).toBe("1:38");
    expect(brushingTotals([session("2026-12-28", 7, { durationSec: 100 }), session("2026-12-28", 20)], 120)).toEqual({ averageSec: 110, count: 2, reached: 1, seconds: 220 });
    expect(brushingTotals([], 120).averageSec).toBe(0);
  });

  it("splits the pressure so it adds up to the duration", () => {
    expect(pressureSplit(session("2026-12-28", 7, { durationSec: 98, highPressureSec: 12, lowPressureSec: 6 }))).toEqual({ good: 80, high: 12, low: 6 });
    expect(pressureSplit(session("2026-12-28", 7, { durationSec: 46, highPressureSec: 0, lowPressureSec: 47 }))).toEqual({ good: 0, high: 0, low: 46 });
    expect(pressureSplit(session("2026-12-28"))).toBeNull();
  });

  it("puts the goal at 80 percent of the bar", () => {
    expect(barShare(120, 120)).toEqual({ fill: 0.8, goal: 0.8 });
    expect(barShare(300, 120).fill).toBe(1);
  });

  it("names the known modes only", () => {
    expect(modeName(0)).toBe("Tägliche Reinigung");
    expect(modeName(42)).toBeNull();
    expect(modeName(null)).toBeNull();
  });
});

describe("history", () => {
  it("loads the last 400 days, or the month of an older day", () => {
    expect(historyRange("2026-12-28", "2026-12-28")).toEqual({ from: "2025-11-24", to: "2026-12-28" });
    expect(historyRange("2025-03-10", "2026-12-28")).toEqual({ from: "2025-02-22", to: "2025-03-31" });
  });

  it("knows whether something was brushed lately", () => {
    expect(hasRecentBrushing([session("2026-12-15")], "2026-12-28")).toBe(true);
    expect(hasRecentBrushing([session("2026-12-14")], "2026-12-28")).toBe(false);
  });
});
