import { useNutritionDay } from "../../../hooks/useNutritionDay";
import { useNutritionStats } from "../../../hooks/useNutritionStats";
import { useSleepNights, useSleepSettings } from "../../../hooks/useSleep";
import { useStepsRange } from "../../../hooks/useSteps";
import { weekBars } from "../../../utils/healthWeek";
import { formatKcal, formatLiters } from "../../../utils/nutrition";
import { shiftDay, todayDay } from "../../../utils/nutritionDay";
import { formatDuration, sleepByDay } from "../../../utils/sleep";
import { formatSteps, lastDays, stepsByDay } from "../../../utils/steps";

/** Kcal count as reached around the goal, the same window as the green dot of the day strip. */
const KCAL_FROM = 0.9;
const KCAL_TO = 1.05;

/** The last seven days of calories, steps, sleep and water, each with its goal. */
export function useHealthWeek() {
  const today = todayDay();
  const from = shiftDay(today, -6);
  const days = lastDays(today);
  const stats = useNutritionStats(from, today);
  const activity = useStepsRange(from, today);
  const nights = useSleepNights(from, today);
  const goal = useNutritionDay(today).data?.goal;
  const { goalMin } = useSleepSettings();

  const logged = (stats.data?.days ?? []).filter((entry) => entry.kcal > 0);
  const kcal = new Map(logged.map((entry) => [entry.day, entry.kcal]));
  const water = new Map((stats.data?.days ?? []).filter((entry) => entry.waterMl > 0).map((entry) => [entry.day, entry.waterMl]));
  const steps = stepsByDay(activity.data ?? []);
  const sleep = new Map([...sleepByDay(nights.data ?? [])].filter(([, night]) => !night.ignored).map(([day, night]) => [day, night.asleepMin]));
  const kcalGoal = goal?.kcal ?? 0;
  const stepGoal = goal?.steps ?? 0;
  const waterGoal = goal?.waterMl ?? 0;

  return {
    charts: [
      { bars: weekBars(days, kcal, kcalGoal, (value) => value >= kcalGoal * KCAL_FROM && value <= kcalGoal * KCAL_TO), format: (value: number) => `${formatKcal(value)} kcal`, goal: `Ziel ${formatKcal(kcalGoal)}`, key: "kcal", name: "Kalorien", skip: today },
      { bars: weekBars(days, steps, stepGoal, (value) => value >= stepGoal), format: formatSteps, goal: `Ziel ${formatSteps(stepGoal)}`, key: "steps", name: "Schritte", skip: today },
      { bars: weekBars(days, sleep, goalMin, (value) => value >= goalMin), format: formatDuration, goal: `Ziel ${formatDuration(goalMin)}`, key: "sleep", name: "Schlaf", skip: undefined },
      { bars: weekBars(days, water, waterGoal, (value) => value >= waterGoal), format: formatLiters, goal: `Ziel ${formatLiters(waterGoal)}`, key: "water", name: "Wasser", skip: today }
    ] as const,
    error: stats.error ?? activity.error ?? nights.error,
    loading: stats.isLoading || activity.isLoading || nights.isLoading,
    reload: async () => Promise.all([stats.refetch(), activity.refetch(), nights.refetch()])
  };
}
