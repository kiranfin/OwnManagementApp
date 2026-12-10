import { effectiveWaterGoal } from "./waterGoal";

describe("effectiveWaterGoal", () => {
  it("adds 500 ml from 28 degrees on", () => {
    expect(effectiveWaterGoal(2500, true, 28)).toBe(3000);
    expect(effectiveWaterGoal(2500, true, 30)).toBe(3000);
  });

  it("keeps the goal below 28 degrees, without weather or with the switch off", () => {
    expect(effectiveWaterGoal(2500, true, 27.9)).toBe(2500);
    expect(effectiveWaterGoal(2500, true, null)).toBe(2500);
    expect(effectiveWaterGoal(2500, false, 35)).toBe(2500);
  });
});
