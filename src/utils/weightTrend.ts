import { WeightPoint } from "../types";
import { parseIsoDate, toIsoDate } from "./todoDates";

/** Smoothing of the trend line. A low value reacts slowly, so a day of water weight does not move it much. */
export const TREND_ALPHA = 0.2;
/** The rate per week is read from this many days. */
export const RATE_WINDOW_DAYS = 14;
/** Fewer days between the first and last weight give a noisy rate, so none is shown. */
const MIN_RATE_SPAN_DAYS = 3;
const DAY_MS = 86_400_000;
const DAYS_PER_WEEK = 7;
const MAX_ESTIMATE_DAYS = 3650;

export type TrendPoint = WeightPoint & { trend: number };

function dayNumber(day: string) {
  const date = parseIsoDate(day);
  return date ? Math.round(date.getTime() / DAY_MS) : 0;
}

/** Exponential moving average over the weights, oldest first. The first weight starts the line. */
export function trendLine(points: WeightPoint[]): TrendPoint[] {
  const sorted = [...points].sort((a, b) => a.day.localeCompare(b.day));
  const result: TrendPoint[] = [];
  for (const point of sorted) {
    const previous = result[result.length - 1]?.trend;
    result.push({ ...point, trend: previous === undefined ? point.kg : previous + TREND_ALPHA * (point.kg - previous) });
  }
  return result;
}

/** Kilograms per week over the last 14 days of the trend line (negative = losing). Null with too little data. */
export function weeklyRate(line: TrendPoint[]): number | null {
  const last = line[line.length - 1];
  if (!last) return null;
  const from = dayNumber(last.day) - RATE_WINDOW_DAYS;
  const window = line.filter((point) => dayNumber(point.day) >= from);
  const first = window[0];
  const span = dayNumber(last.day) - dayNumber(first.day);
  if (window.length < 2 || span < MIN_RATE_SPAN_DAYS) return null;
  return ((last.trend - first.trend) / span) * DAYS_PER_WEEK;
}

/** Day the trend reaches the target at the current rate. Null when the trend moves away from it or stands still. */
export function estimatedDate(line: TrendPoint[], targetKg: number, rate: number | null): string | null {
  const last = line[line.length - 1];
  if (!last || rate === null || rate === 0) return null;
  const remaining = targetKg - last.trend;
  if (Math.sign(remaining) !== Math.sign(rate)) return remaining === 0 ? last.day : null;
  const days = Math.ceil((Math.abs(remaining) / Math.abs(rate)) * DAYS_PER_WEEK);
  if (days > MAX_ESTIMATE_DAYS) return null;
  const date = parseIsoDate(last.day);
  if (!date) return null;
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}
