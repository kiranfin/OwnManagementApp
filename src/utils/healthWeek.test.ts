import { weekAverage, weekBars } from "./healthWeek";

const days = ["2027-01-04", "2027-01-05", "2027-01-06"];
const bars = weekBars(days, new Map([[days[0], 5000], [days[2], 10000]]), 8000, (value) => value >= 8000);

describe("weekBars", () => {
  it("scales against the highest value and marks the days that reached the goal", () => {
    expect(bars.map((bar) => [bar.value, bar.share, bar.reached])).toEqual([
      [5000, 0.5, false],
      [null, 0, false],
      [10000, 1, true]
    ]);
  });

  it("scales against the goal while every value stays below it", () => {
    expect(weekBars(days, new Map([[days[0], 4000]]), 8000, () => false)[0].share).toBe(0.5);
  });
});

describe("weekAverage", () => {
  it("leaves out empty days and the day that is skipped", () => {
    expect(weekAverage(bars)).toBe(7500);
    expect(weekAverage(bars, days[2])).toBe(5000);
    expect(weekAverage([])).toBeNull();
  });
});
