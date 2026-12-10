import { ActivityDay, NutritionDay } from "../../types";
import { stepsByDay } from "../../utils/steps";

/** Everything the Schritte views need, built once by the screen. */
export type StepsOverview = {
  activeKcal: number;
  /** Steps per day of the loaded range, with the shown day set to `steps`. */
  byDay: Map<string, number>;
  day: string;
  goal: number;
  stepLengthCm: number;
  steps: number;
  today: string;
};

/**
 * Joins the day from the backend, the range from the backend and the hourly read from Health Connect. The hourly
 * read is newer than the last sync, so the day uses whichever count is higher.
 */
export function buildStepsOverview(day: NutritionDay, range: ActivityDay[], hours: number[] | undefined, today: string): StepsOverview {
  const hourlyTotal = hours ? hours.reduce((sum, value) => sum + value, 0) : 0;
  const steps = Math.max(day.activity?.steps ?? 0, hourlyTotal);
  const byDay = stepsByDay(range);
  byDay.set(day.day, steps);
  return { activeKcal: day.activity?.activeKcal ?? 0, byDay, day: day.day, goal: day.goal.steps, stepLengthCm: day.goal.stepLengthCm, steps, today };
}
