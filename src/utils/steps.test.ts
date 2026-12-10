import {
  averageSteps,
  formatKm,
  formatSteps,
  lastDays,
  monthBounds,
  monthCells,
  peakHour,
  stepPercent,
  stepRest,
  stepShare,
  stepsKm,
  stepStreak
} from "./steps";

describe("steps formatting", () => {
  it("formats steps and km the German way", () => {
    expect(formatSteps(7842)).toBe("7.842");
    expect(formatKm(stepsKm(7842, 72))).toBe("5,6 km");
  });

  it("gives whole percent above 100 and a capped share", () => {
    expect(stepPercent(7842, 10000)).toBe(78);
    expect(stepPercent(11204, 10000)).toBe(112);
    expect(stepShare(11204, 10000)).toBe(1);
    expect(stepShare(5000, 0)).toBe(0);
  });

  it("shows the rest or how far the goal was passed", () => {
    expect(stepRest(7842, 10000)).toEqual({ label: "Bis zum Ziel", value: "2.158" });
    expect(stepRest(11204, 10000)).toEqual({ label: "Über dem Ziel", value: "+1.204" });
  });
});

describe("stepStreak", () => {
  const steps = new Map([
    ["2026-12-07", 4210],
    ["2026-12-08", 10560],
    ["2026-12-09", 10870],
    ["2026-12-10", 11020]
  ]);

  it("counts the reached days ending yesterday while today is still open", () => {
    expect(stepStreak(new Map([...steps, ["2026-12-11", 7842]]), 10000, "2026-12-11")).toBe(3);
  });

  it("counts today once it is reached", () => {
    expect(stepStreak(new Map([...steps, ["2026-12-11", 10100]]), 10000, "2026-12-11")).toBe(4);
  });

  it("is zero after a missed day", () => {
    expect(stepStreak(steps, 10000, "2026-12-12")).toBe(0);
  });
});

describe("days", () => {
  it("lists the last seven days oldest first", () => {
    expect(lastDays("2026-12-11")).toEqual(["2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"]);
  });

  it("averages over all days, missing ones as zero", () => {
    expect(averageSteps(new Map([["2026-12-10", 9000]]), ["2026-12-10", "2026-12-11"])).toBe(4500);
    expect(averageSteps(new Map(), [])).toBe(0);
  });

  it("finds the busiest hour", () => {
    const hours = Array.from({ length: 24 }, () => 0);
    hours[8] = 1240;
    hours[12] = 1450;
    expect(peakHour(hours)).toEqual({ hour: 12, steps: 1450 });
    expect(peakHour(Array.from({ length: 24 }, () => 0))).toBeNull();
  });

  it("builds a Monday first month grid", () => {
    expect(monthBounds("2026-12-11")).toEqual({ first: "2026-12-01", last: "2026-12-31", length: 31 });
    const cells = monthCells("2026-12-11");
    // 1 December 2026 is a Tuesday, so one empty cell comes first.
    expect(cells[0]).toBeNull();
    expect(cells[1]).toBe("2026-12-01");
    expect(cells.length % 7).toBe(0);
    expect(cells.filter(Boolean)).toHaveLength(31);
  });
});
