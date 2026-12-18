import { DiaryEntry, MacroTotals, NutritionDay, WaterEntry } from "../types";
import { MEAL_ORDER } from "./nutrition";

const round = (value: number) => Math.round(value * 10) / 10;

export function allEntries(day: NutritionDay) {
  return day.meals.flatMap((meal) => meal.entries);
}

/** Rebuilds meals, totals and water of a cached day after its entries changed, so the screen updates before the backend answers. */
export function rebuildDay(day: NutritionDay, entries: DiaryEntry[], water: WaterEntry[]): NutritionDay {
  const totals = entries.reduce<MacroTotals>(
    (sum, entry) => ({ carbs: round(sum.carbs + entry.carbs), fat: round(sum.fat + entry.fat), kcal: round(sum.kcal + entry.kcal), protein: round(sum.protein + entry.protein) }),
    { carbs: 0, fat: 0, kcal: 0, protein: 0 }
  );

  return {
    ...day,
    meals: MEAL_ORDER.map((meal) => {
      const mealEntries = entries.filter((entry) => entry.meal === meal);
      return { entries: mealEntries, kcal: round(mealEntries.reduce((sum, entry) => sum + entry.kcal, 0)), meal };
    }),
    totals,
    water: { entries: water, totalMl: water.reduce((sum, entry) => sum + entry.ml, 0) }
  };
}

export const addEntryToDay = (day: NutritionDay, entry: DiaryEntry) => rebuildDay(day, [...allEntries(day), entry], day.water.entries);

export const removeEntryFromDay = (day: NutritionDay, id: string) =>
  rebuildDay(day, allEntries(day).filter((entry) => entry.id !== id), day.water.entries);

/** An entry with a new amount and meal. The values scale with the amount, as the backend does it. */
export function patchEntry(entry: DiaryEntry, patch: { amount?: number; meal?: DiaryEntry["meal"] }): DiaryEntry {
  const ratio = patch.amount === undefined ? 1 : patch.amount / entry.amount;
  return {
    ...entry,
    amount: patch.amount ?? entry.amount,
    carbs: round(entry.carbs * ratio),
    fat: round(entry.fat * ratio),
    kcal: round(entry.kcal * ratio),
    meal: patch.meal ?? entry.meal,
    protein: round(entry.protein * ratio)
  };
}

export const updateEntryInDay = (day: NutritionDay, id: string, patch: { amount?: number; meal?: DiaryEntry["meal"] }) =>
  rebuildDay(day, allEntries(day).map((entry) => (entry.id === id ? patchEntry(entry, patch) : entry)), day.water.entries);

export const addWaterToDay = (day: NutritionDay, water: WaterEntry) => rebuildDay(day, allEntries(day), [...day.water.entries, water]);

export const removeWaterFromDay = (day: NutritionDay, id: string) => rebuildDay(day, allEntries(day), day.water.entries.filter((entry) => entry.id !== id));

/** Swaps an entry (the temporary one) for another (the one the backend returned). */
export const replaceEntryInDay = (day: NutritionDay, id: string, entry: DiaryEntry) =>
  rebuildDay(day, allEntries(day).map((current) => (current.id === id ? entry : current)), day.water.entries);

/** Removes every entry of one meal. */
export const clearMealInDay = (day: NutritionDay, meal: DiaryEntry["meal"]) =>
  rebuildDay(day, allEntries(day).filter((entry) => entry.meal !== meal), day.water.entries);

/** Swaps temporary entries (the optimistic copies) for the entries the backend created. */
export const replaceEntriesInDay = (day: NutritionDay, ids: string[], entries: DiaryEntry[]) =>
  rebuildDay(day, [...allEntries(day).filter((entry) => !ids.includes(entry.id)), ...entries], day.water.entries);
