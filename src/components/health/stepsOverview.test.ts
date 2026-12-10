import { NutritionDay } from "../../types";
import { buildStepsOverview } from "./stepsOverview";

const day = { activity: { activeKcal: 320, steps: 7000 }, day: "2026-12-11", goal: { stepLengthCm: 72, steps: 10000 } } as NutritionDay;

describe("buildStepsOverview", () => {
  it("prefers the newer hourly read when it counts more steps", () => {
    const hours = Array.from({ length: 24 }, () => 0);
    hours[12] = 7842;
    const overview = buildStepsOverview(day, [{ activeKcal: 300, day: "2026-12-10", steps: 11020 }], hours, "2026-12-11");

    expect(overview.steps).toBe(7842);
    expect(overview.byDay.get("2026-12-11")).toBe(7842);
    expect(overview.byDay.get("2026-12-10")).toBe(11020);
  });

  it("keeps the synced count without an hourly read", () => {
    expect(buildStepsOverview(day, [], undefined, "2026-12-11").steps).toBe(7000);
  });
});
