import { estimatedDate, trendLine, weeklyRate } from "./weightTrend";

const points = (values: number[], start = "2026-12-01") =>
  values.map((kg, index) => ({ day: `2026-12-${String(Number(start.slice(8)) + index).padStart(2, "0")}`, kg }));

describe("trendLine", () => {
  it("starts at the first weight and smooths the next ones", () => {
    const line = trendLine(points([80, 79, 81]));
    expect(line[0].trend).toBe(80);
    expect(line[1].trend).toBeCloseTo(79.8, 5);
    expect(line[2].trend).toBeCloseTo(80.04, 5);
  });

  it("sorts unordered input", () => {
    expect(trendLine([{ day: "2026-12-02", kg: 79 }, { day: "2026-12-01", kg: 80 }]).map((point) => point.day)).toEqual(["2026-12-01", "2026-12-02"]);
  });
});

describe("weeklyRate", () => {
  it("is null without enough data", () => {
    expect(weeklyRate([])).toBeNull();
    expect(weeklyRate(trendLine(points([80])))).toBeNull();
    expect(weeklyRate(trendLine(points([80, 79])))).toBeNull();
  });

  it("is negative while the weight falls", () => {
    const rate = weeklyRate(trendLine(points([80, 79.8, 79.6, 79.4, 79.2, 79, 78.8, 78.6])));
    expect(rate).not.toBeNull();
    expect(rate ?? 0).toBeLessThan(0);
  });

  it("is zero for a flat weight", () => {
    expect(weeklyRate(trendLine(points([80, 80, 80, 80, 80])))).toBeCloseTo(0, 8);
  });
});

describe("estimatedDate", () => {
  const falling = trendLine(points([80, 80, 80, 80, 80, 80, 80, 80]));

  it("is null when there is no rate or the trend moves away", () => {
    expect(estimatedDate(falling, 75, null)).toBeNull();
    expect(estimatedDate(falling, 75, 0.2)).toBeNull();
    expect(estimatedDate(falling, 85, -0.2)).toBeNull();
  });

  it("counts the weeks to the target", () => {
    expect(estimatedDate(falling, 79, -0.5)).toBe("2026-12-22");
  });

  it("gives up when the target is far away", () => {
    expect(estimatedDate(falling, 60, -0.001)).toBeNull();
  });
});
