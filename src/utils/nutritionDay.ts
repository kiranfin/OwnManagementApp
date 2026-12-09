import { NutritionStatsDay } from "../types";
import { addDays, parseIsoDate, toIsoDate } from "./todoDates";

const STRIP_DAYS = 7;

/** Today as "YYYY-MM-DD" in the phone's local time. The backend never works out the day itself. */
export function todayDay(now = new Date()) {
  return toIsoDate(now);
}

export function shiftDay(day: string, amount: number) {
  const date = parseIsoDate(day);
  return date ? toIsoDate(addDays(date, amount)) : day;
}

/**
 * The seven days of the strip. They end today, so today is the last one. A day further back moves the
 * window back far enough to show it (selected day plus three days after it).
 */
export function stripDays(selected: string, today: string) {
  const start = shiftDay(today, -(STRIP_DAYS - 1));
  let end = today;
  if (selected < start) end = shiftDay(selected, 3) < today ? shiftDay(selected, 3) : today;
  if (selected > today) end = selected;
  return Array.from({ length: STRIP_DAYS }, (_, index) => shiftDay(end, index - (STRIP_DAYS - 1)));
}

export type DayDot = "ok" | "over" | "none";

const OVER_SHARE = 1.05;

/** Green in goal, red over, nothing for days without entries or under the goal. */
export function dayDot(stats: NutritionStatsDay | undefined): DayDot {
  if (!stats || stats.kcal === 0) return "none";
  if (stats.inGoal) return "ok";
  return stats.kcal > stats.goal * OVER_SHARE ? "over" : "none";
}

/** "Mi, 9. Dez." for headers. */
export function formatDayTitle(day: string) {
  const date = parseIsoDate(day);
  if (!date) return day;
  const weekday = date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "");
  const month = date.toLocaleDateString("de-DE", { month: "short" }).replace(".", "");
  return `${weekday}, ${date.getDate()}. ${month}.`;
}

/** "Heute", "Gestern" or the date, for chips that pick a day. */
export function relativeDayLabel(day: string, today: string) {
  if (day === today) return "Heute";
  if (day === shiftDay(today, -1)) return "Gestern";
  return formatDayTitle(day);
}
