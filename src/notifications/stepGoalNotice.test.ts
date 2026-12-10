import { NutritionDay } from "../types";
import { shouldNotifyStepGoal } from "./stepGoalNotice";

const goal = { stepGoalNotify: true, stepLengthCm: 72, steps: 10000 } as NutritionDay["goal"];

describe("shouldNotifyStepGoal", () => {
  it("notifies the first read that reaches the goal", () => {
    expect(shouldNotifyStepGoal(goal, 10020, "2026-12-11", "2026-12-10")).toBe(true);
    expect(shouldNotifyStepGoal(goal, 10020, "2026-12-11", null)).toBe(true);
  });

  it("stays quiet below the goal, a second time the same day and when switched off", () => {
    expect(shouldNotifyStepGoal(goal, 9990, "2026-12-11", null)).toBe(false);
    expect(shouldNotifyStepGoal(goal, 12000, "2026-12-11", "2026-12-11")).toBe(false);
    expect(shouldNotifyStepGoal({ ...goal, stepGoalNotify: false }, 12000, "2026-12-11", null)).toBe(false);
  });
});
