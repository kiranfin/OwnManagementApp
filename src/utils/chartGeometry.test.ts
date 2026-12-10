import { scaleBars, scaleLine } from "./chartGeometry";

describe("scaleBars", () => {
  it("scales all bars on one scale with the goal inside", () => {
    const { bars, goalY } = scaleBars([1000, 2000, 3000], 2000, 100);
    expect(bars[2].height).toBeGreaterThan(bars[1].height);
    expect(bars[1].height).toBeCloseTo(100 - goalY, 8);
    expect(bars.every((bar) => bar.height <= 100)).toBe(true);
  });

  it("never draws a negative height and copes with no values", () => {
    expect(scaleBars([-5], 2000, 100).bars[0].height).toBe(0);
    expect(scaleBars([], 2000, 100).bars).toEqual([]);
  });
});

describe("scaleLine", () => {
  it("puts the first and last day at the edges and the lowest value at the bottom", () => {
    const points = scaleLine([0, 5, 10], [82, 80, 81], 200, 100);
    expect(points[0].x).toBe(0);
    expect(points[2].x).toBe(200);
    expect(points[1].y).toBeGreaterThan(points[0].y);
  });

  it("centers a single point and handles flat values", () => {
    expect(scaleLine([3], [80], 200, 100)).toEqual([{ x: 100, y: 50 }]);
    expect(scaleLine([0, 1], [80, 80], 100, 100).every((point) => Number.isFinite(point.y))).toBe(true);
  });
});
