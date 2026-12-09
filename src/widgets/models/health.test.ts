import { NutritionDay } from "../../types";
import { buildHealthView } from "./health";

function day(eaten: number, waterMl: number, loggedMeals: string[] = []): NutritionDay {
  return {
    budget: 2100,
    goal: { waterMl: 2000 },
    meals: ["BREAKFAST", "LUNCH", "SNACK", "DINNER"].map((meal) => ({ entries: loggedMeals.includes(meal) ? [{ id: meal }] : [], kcal: 0, meal })),
    totals: { carbs: 0, fat: 0, kcal: eaten, protein: 0 },
    water: { entries: [], totalMl: waterMl }
  } as unknown as NutritionDay;
}

describe("buildHealthView", () => {
  it("shows what is left and the water progress", () => {
    const view = buildHealthView(day(620, 1250), new Date(2026, 11, 10, 8));

    expect(view.summary).toBe("Noch 1.480 kcal");
    expect(view.detail).toBe("620 von 2.100 kcal");
    expect(view.eatenPercent).toBe(30);
    expect(view.over).toBe(false);
    expect(view.water).toEqual({ goalMl: 2000, label: "1,25 l von 2 l", ml: 1250, percent: 63 });
    expect(view.missing).toBeNull();
  });

  it("says how far over the budget the day is and caps the bar", () => {
    const view = buildHealthView(day(2320, 3000), new Date(2026, 11, 10, 12));

    expect(view.summary).toBe("220 kcal drüber");
    expect(view.over).toBe(true);
    expect(view.eatenPercent).toBe(100);
    expect(view.water.percent).toBe(100);
  });

  it("names the meal that is overdue", () => {
    expect(buildHealthView(day(0, 0, ["BREAKFAST", "LUNCH"]), new Date(2026, 11, 10, 21)).missing).toBe("Abendessen fehlt");
  });
});
