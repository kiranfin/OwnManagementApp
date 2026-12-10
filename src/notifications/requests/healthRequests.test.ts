import { defaultHealthReminders } from "../../store/notification.store";
import { NutritionDay } from "../../types";
import { buildHealthRequests, HEALTH_WATER_CATEGORY } from "./healthRequests";

jest.mock("expo-notifications", () => ({
  SchedulableTriggerInputTypes: { DATE: "date" }
}));
jest.mock("expo-secure-store", () => ({}));

const NOW = new Date(2026, 11, 10, 12, 0);

function day(waterMl: number, loggedMeals: string[] = []): NutritionDay {
  return {
    goal: { waterMl: 2000 },
    meals: ["BREAKFAST", "LUNCH", "SNACK", "DINNER"].map((meal) => ({ entries: loggedMeals.includes(meal) ? [{ id: meal }] : [], kcal: 0, meal })),
    water: { entries: [], totalMl: waterMl }
  } as unknown as NutritionDay;
}

const water = { ...defaultHealthReminders, water: { ...defaultHealthReminders.water, enabled: true } };
const meals = { ...defaultHealthReminders, meals: { ...defaultHealthReminders.meals, enabled: true } };
const ids = (requests: ReturnType<typeof buildHealthRequests>) => requests.map((request) => request.identifier);

describe("buildHealthRequests", () => {
  it("plans nothing while both reminders are off", () => {
    expect(buildHealthRequests(defaultHealthReminders, day(0), {}, NOW)).toEqual([]);
  });

  it("plans the rest of today and all of tomorrow for water", () => {
    const requests = buildHealthRequests(water, day(500), {}, NOW);

    expect(ids(requests)).toEqual([
      "health-water-2026-12-10-13",
      "health-water-2026-12-10-15",
      "health-water-2026-12-10-17",
      "health-water-2026-12-10-19",
      ...[9, 11, 13, 15, 17, 19].map((hour) => `health-water-2026-12-11-${hour}`)
    ]);
    expect(requests[0].content.categoryIdentifier).toBe(HEALTH_WATER_CATEGORY);
    expect(requests[0].content.body).toBe("Heute 0,5 l von 2 l.");
  });

  it("skips the rest of today once the water goal is reached", () => {
    expect(ids(buildHealthRequests(water, day(2000), {}, NOW)).every((id) => id?.includes("2026-12-11"))).toBe(true);
  });

  it("reminds only of meals that are still empty and not yet past", () => {
    const requests = buildHealthRequests(meals, day(0, ["LUNCH"]), {}, NOW);

    expect(ids(requests)).toEqual([
      "health-meal-2026-12-10-DINNER",
      "health-meal-2026-12-11-BREAKFAST",
      "health-meal-2026-12-11-LUNCH",
      "health-meal-2026-12-11-DINNER"
    ]);
  });

  it("does not skip anything without a cached day", () => {
    expect(ids(buildHealthRequests(meals, undefined, {}, NOW))).toContain("health-meal-2026-12-10-LUNCH");
  });
});

describe("buildHealthRequests water snooze", () => {
  const snooze = { "health:water": new Date(2026, 11, 10, 16, 30).toISOString() };

  it("skips the reminders before the snooze and adds one at its time, so a new plan keeps it", () => {
    const requests = buildHealthRequests(water, day(500), snooze, NOW);
    const waterIds = ids(requests);
    expect(waterIds).not.toContain("health-water-2026-12-10-13");
    expect(waterIds).not.toContain("health-water-2026-12-10-15");
    expect(waterIds).toContain("health-water-2026-12-10-17");
    expect(requests.find((request) => request.identifier === "health-water-snooze")?.trigger).toMatchObject({ date: new Date(2026, 11, 10, 16, 30) });
  });

  it("adds no snooze reminder once the water goal is reached", () => {
    expect(ids(buildHealthRequests(water, day(2000), snooze, NOW))).not.toContain("health-water-snooze");
  });
});
