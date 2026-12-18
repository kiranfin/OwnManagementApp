import { DiaryEntry, NutritionDay } from "../types";
import { addEntryToDay, addWaterToDay, removeEntryFromDay, replaceEntriesInDay, removeWaterFromDay, updateEntryInDay } from "./nutritionCache";

const emptyDay = { activity: null, budget: 2000, day: "2026-12-09", goal: { kcal: 2000 }, meals: [], profileSaved: true, totals: { carbs: 0, fat: 0, kcal: 0, protein: 0 }, water: { entries: [], totalMl: 0 } } as unknown as NutritionDay;
const entry = (id: string, kcal: number, meal: DiaryEntry["meal"] = "BREAKFAST", amount = 100) => ({ amount, carbs: 10, fat: 1, id, kcal, meal, protein: 2 }) as DiaryEntry;

describe("nutritionCache", () => {
  it("adds an entry to its meal and the totals", () => {
    const day = addEntryToDay(addEntryToDay(emptyDay, entry("a", 100)), entry("b", 250, "DINNER"));

    expect(day.totals.kcal).toBe(350);
    expect(day.meals.find((meal) => meal.meal === "DINNER")?.entries).toHaveLength(1);
    expect(day.meals.find((meal) => meal.meal === "BREAKFAST")?.kcal).toBe(100);
  });

  it("scales an entry with its amount and moves it to another meal", () => {
    const start = addEntryToDay(emptyDay, entry("a", 100, "BREAKFAST", 100));
    const day = updateEntryInDay(start, "a", { amount: 150, meal: "LUNCH" });

    expect(day.meals.find((meal) => meal.meal === "LUNCH")?.entries[0]).toMatchObject({ amount: 150, kcal: 150, protein: 3 });
    expect(day.meals.find((meal) => meal.meal === "BREAKFAST")?.entries).toHaveLength(0);
  });

  it("removes an entry", () => {
    const day = removeEntryFromDay(addEntryToDay(emptyDay, entry("a", 100)), "a");

    expect(day.totals.kcal).toBe(0);
  });

  it("adds and removes water and keeps the total", () => {
    const added = addWaterToDay(addWaterToDay(emptyDay, { createdAt: "", day: "", id: "w1", kind: "WATER", ml: 250 }), { createdAt: "", day: "", id: "w2", kind: "TEA", ml: 200 });

    expect(added.water.totalMl).toBe(450);
    expect(removeWaterFromDay(added, "w1").water.totalMl).toBe(200);
  });

  it("swaps the temporary copies of a copy for the entries the backend created", () => {
    const copies = addEntryToDay(addEntryToDay(emptyDay, entry("temp-1", 100, "LUNCH")), entry("temp-2", 50, "LUNCH"));
    const day = replaceEntriesInDay(copies, ["temp-1", "temp-2"], [entry("real-1", 100, "LUNCH"), entry("real-2", 50, "LUNCH")]);

    expect(day.meals.find((meal) => meal.meal === "LUNCH")?.entries.map((item) => item.id)).toEqual(["real-1", "real-2"]);
    expect(day.totals.kcal).toBe(150);
  });
});
