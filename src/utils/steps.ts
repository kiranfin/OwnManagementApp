import { ActivityDay } from "../types";
import { formatNumber } from "./nutrition";
import { shiftDay } from "./nutritionDay";
import { parseIsoDate } from "./todoDates";

const CM_PER_KM = 100_000;
const PERCENT = 100;
const WEEK_DAYS = 7;
/** A day counts as "over half" in the month calendar from this share of the goal. */
export const HALF_GOAL_SHARE = 0.5;
/** Quick picks in the goal sheet. */
export const STEP_GOAL_PRESETS = [6000, 8000, 10000, 12000];
export const STEP_GOAL_STEP = 500;
export const STEP_GOAL_MIN = 1000;
export const STEP_GOAL_MAX = 50000;
export const STEP_LENGTH_MIN = 40;
export const STEP_LENGTH_MAX = 120;

/** "7.842". */
export const formatSteps = (steps: number) => formatNumber(Math.round(steps));

/** Kilometers walked, estimated from the step length. */
export function stepsKm(steps: number, stepLengthCm: number) {
  return (steps * stepLengthCm) / CM_PER_KM;
}

/** "5,6 km". */
export const formatKm = (km: number) => `${formatNumber(km, 1)} km`;

/** Whole percent of the goal, above 100 once it is passed. */
export function stepPercent(steps: number, goal: number) {
  return goal > 0 ? Math.floor((steps / goal) * PERCENT) : 0;
}

/** Share of the goal for bars and rings, from 0 to 1. */
export function stepShare(steps: number, goal: number) {
  return goal > 0 ? Math.min(1, steps / goal) : 0;
}

/** What the cards show under the number: the rest to the goal, or how far it was passed. */
export function stepRest(steps: number, goal: number) {
  const rest = goal - steps;
  return rest > 0 ? { label: "Bis zum Ziel", value: formatSteps(rest) } : { label: "Über dem Ziel", value: `+${formatSteps(-rest)}` };
}

/** Steps by day from the backend list. */
export function stepsByDay(days: ActivityDay[]) {
  return new Map(days.map((entry) => [entry.day, entry.steps]));
}

/**
 * Days in a row that reached the goal, ending yesterday. Today counts once it is reached too, so the streak never
 * drops during a day that is still open.
 */
export function stepStreak(steps: Map<string, number>, goal: number, today: string) {
  let streak = (steps.get(today) ?? 0) >= goal ? 1 : 0;
  let day = shiftDay(today, -1);
  while ((steps.get(day) ?? 0) >= goal) {
    streak += 1;
    day = shiftDay(day, -1);
  }
  return streak;
}

/** The `count` days ending with `last`, oldest first. */
export function lastDays(last: string, count = WEEK_DAYS) {
  return Array.from({ length: count }, (_, index) => shiftDay(last, index - (count - 1)));
}

/** Average of the given days, days without data count as zero. */
export function averageSteps(steps: Map<string, number>, days: string[]) {
  if (days.length === 0) return 0;
  return Math.round(days.reduce((sum, day) => sum + (steps.get(day) ?? 0), 0) / days.length);
}

/** The hour with the most steps, or null on a day without any. */
export function peakHour(hours: number[]): { hour: number; steps: number } | null {
  let best: { hour: number; steps: number } | null = null;
  for (let hour = 0; hour < hours.length; hour += 1) {
    const steps = hours[hour];
    if (steps > 0 && (best === null || steps > best.steps)) best = { hour, steps };
  }
  return best;
}

/** First and last day of the month of `day`. */
export function monthBounds(day: string) {
  const date = parseIsoDate(day) ?? new Date();
  const first = `${day.slice(0, 8)}01`;
  const length = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return { first, last: `${day.slice(0, 8)}${String(length).padStart(2, "0")}`, length };
}

/** Month calendar from Monday: null for the empty cells before the first and after the last day. */
export function monthCells(day: string): (string | null)[] {
  const { first, length } = monthBounds(day);
  const start = parseIsoDate(first) ?? new Date();
  const lead = (start.getDay() + WEEK_DAYS - 1) % WEEK_DAYS;
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let index = 0; index < length; index += 1) cells.push(shiftDay(first, index));
  while (cells.length % WEEK_DAYS !== 0) cells.push(null);
  return cells;
}

/** "Sa" for chart labels. */
export function weekdayShort(day: string) {
  const date = parseIsoDate(day);
  return date ? date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "") : day;
}

/** "Heute" or "Donnerstag" for the week list. */
export function weekdayLong(day: string, today: string) {
  if (day === today) return "Heute";
  const date = parseIsoDate(day);
  return date ? date.toLocaleDateString("de-DE", { weekday: "long" }) : day;
}
