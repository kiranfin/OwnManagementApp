import { NutritionDay } from "../../types";
import { formatKcal, formatLiters, MEAL_META, missingMeal, share } from "../../utils/nutrition";

const PERCENT = 100;

export type HealthView = {
  /** "620 von 2.100 kcal". */
  detail: string;
  eaten: number;
  /** Share of the kcal budget eaten, whole percent from 0 to 100, for the bar. */
  eatenPercent: number;
  /** "Abendessen fehlt" once a meal is overdue, else null. */
  missing: string | null;
  over: boolean;
  /** "Noch 1.480 kcal" or "220 kcal drüber". */
  summary: string;
  water: { goalMl: number; label: string; ml: number; percent: number };
};

/** What the Health and Wasser widgets show for one day. The hot day bonus is left out, the widget has no weather at hand. */
export function buildHealthView(day: NutritionDay, now: Date): HealthView {
  const remaining = day.budget - day.totals.kcal;
  const over = remaining < 0;
  const missing = missingMeal(day, now);
  return {
    detail: `${formatKcal(day.totals.kcal)} von ${formatKcal(day.budget)} kcal`,
    eaten: day.totals.kcal,
    eatenPercent: Math.round(Math.min(1, share(day.totals.kcal, day.budget)) * PERCENT),
    missing: missing ? `${MEAL_META[missing].label} fehlt` : null,
    over,
    summary: over ? `${formatKcal(-remaining)} kcal drüber` : `Noch ${formatKcal(remaining)} kcal`,
    water: {
      goalMl: day.goal.waterMl,
      label: `${formatLiters(day.water.totalMl)} von ${formatLiters(day.goal.waterMl)}`,
      ml: day.water.totalMl,
      percent: Math.round(Math.min(1, share(day.water.totalMl, day.goal.waterMl)) * PERCENT)
    }
  };
}
