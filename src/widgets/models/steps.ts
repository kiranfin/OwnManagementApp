import { ActivityDay, NutritionDay } from "../../types";
import { formatKcal } from "../../utils/nutrition";
import { averageSteps, formatKm, formatSteps, lastDays, stepPercent, stepRest, stepShare, stepsByDay, stepsKm, stepStreak, weekdayShort } from "../../utils/steps";
import { todayDay } from "../../utils/nutritionDay";

const PERCENT = 100;
/** A number read by the app longer ago than this asks to open the app, because the widget cannot read on its own. */
export const STALE_AFTER_MS = 30 * 60_000;

export type StepsWidgetDay = { current: boolean; letter: string; reached: boolean; short: string; steps: number };

export type StepsWidgetView = {
  activeKcal: string;
  /** "Schnitt 9.436" of the last seven days. */
  average: string;
  /** "von 10.000" or "Ziel geschafft". */
  goalLine: string;
  km: string;
  /** "78 %", can pass 100. */
  percent: string;
  reached: boolean;
  rest: { label: string; value: string };
  /** Share of the goal for bar and ring, 0 to 100. */
  share: number;
  /** True when the number comes from an old read of the app and the widget cannot read Health Connect itself. */
  stale: boolean;
  steps: string;
  stepsCount: number;
  /** "3 Tage in Folge geschafft", null without a streak. */
  streak: string | null;
  /** Time of the number ("Stand 17:40"), null when unknown. */
  readAt: number | null;
  /** The last seven days up to today, oldest first. */
  week: StepsWidgetDay[];
  weekGoal: number;
};

type StepsWidgetInput = {
  day: NutritionDay;
  /** Steps read in the widget task from Health Connect, null without background reading. */
  liveSteps: number | null;
  now: Date;
  range: ActivityDay[];
  /** When the app last read Health Connect, used when there is no live read. */
  readTime: number | null;
};

/** What the Schritte widget shows: today's count from the freshest source, the goal and the last seven days. */
export function buildStepsView({ day, liveSteps, now, range, readTime }: StepsWidgetInput): StepsWidgetView {
  const today = todayDay(now);
  const stepsCount = Math.max(liveSteps ?? 0, day.activity?.steps ?? 0);
  const goal = day.goal.steps;
  const reached = stepsCount >= goal;
  const byDay = stepsByDay(range);
  byDay.set(today, stepsCount);
  const days = lastDays(today);
  const streak = stepStreak(byDay, goal, today);
  const readAt = liveSteps !== null ? now.getTime() : readTime;

  return {
    activeKcal: `${formatKcal(day.activity?.activeKcal ?? 0)} kcal`,
    average: `Schnitt ${formatSteps(averageSteps(byDay, days))}`,
    goalLine: reached ? "Ziel geschafft" : `von ${formatSteps(goal)}`,
    km: formatKm(stepsKm(stepsCount, day.goal.stepLengthCm)),
    percent: `${stepPercent(stepsCount, goal)} %`,
    reached,
    readAt,
    rest: stepRest(stepsCount, goal),
    share: Math.round(stepShare(stepsCount, goal) * PERCENT),
    stale: liveSteps === null && (readAt === null || now.getTime() - readAt > STALE_AFTER_MS),
    steps: formatSteps(stepsCount),
    stepsCount,
    streak: streak > 0 ? `${streak} ${streak === 1 ? "Tag" : "Tage"} in Folge geschafft` : null,
    week: days.map((entry) => {
      const steps = byDay.get(entry) ?? 0;
      const short = weekdayShort(entry);
      return { current: entry === today, letter: short.charAt(0), reached: steps >= goal, short, steps };
    }),
    weekGoal: goal
  };
}

/** "Stand 17:40" for the time of the number, null when it is unknown. */
export function standLabel(readAt: number | null) {
  return readAt ? `Stand ${new Date(readAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}` : null;
}
