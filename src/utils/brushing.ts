import { BrushingSession } from "../types";
import { shiftDay } from "./nutritionDay";
import { monthBounds } from "./steps";
import { parseIsoDate, toIsoDate } from "./todoDates";

/** Brushing before this hour counts for the day before. */
const DAY_START_HOUR = 5;
const MIDDAY_HOUR = 11;
const EVENING_HOUR = 17;
/** From this many seconds with too much pressure the brushing is marked. */
export const HIGH_PRESSURE_SEC = 5;
export const DEFAULT_BRUSH_GOAL_SEC = 120;
export const DEFAULT_BRUSH_PER_DAY = 2;
/** The bars end a quarter after the goal, so the goal line sits at 80 percent. */
const BAR_SCALE = 1.25;
/** The backend answers at most this many days at once. */
const HISTORY_DAYS = 400;
/** Days before a month that the week view of its first days needs. */
const LEAD_DAYS = 7;
const RECENT_DAYS = 14;

export type BrushingSlot = "Abends" | "Mittags" | "Morgens";

const MODE_NAMES: Record<number, string> = {
  0: "Tägliche Reinigung",
  1: "Sensitiv",
  2: "Zahnfleischpflege",
  3: "Aufhellen",
  4: "Intensiv",
  5: "Supersensitiv",
  6: "Zungenreinigung",
  11: "Smart Adapt",
  12: "Sanftes Aufhellen"
};

/** Day a brushing counts for, in the phone's local time. */
export function brushingDay(startedAt: Date) {
  const day = toIsoDate(startedAt);
  return startedAt.getHours() < DAY_START_HOUR ? shiftDay(day, -1) : day;
}

/** "Today" of the toothbrushing pages: until 05:00 it is still the day before. */
export const brushingToday = (now = new Date()) => brushingDay(now);

/** Start of a typed entry: a time before 05:00 means the night after `day`. */
export function manualStart(day: string, minutes: number) {
  const hour = Math.floor(minutes / 60);
  const date = parseIsoDate(day) ?? new Date();
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + (hour < DAY_START_HOUR ? 1 : 0), hour, minutes % 60);
}

export function brushingSlot(startedAt: string | Date): BrushingSlot {
  const hour = new Date(startedAt).getHours();
  if (hour >= DAY_START_HOUR && hour < MIDDAY_HOUR) return "Morgens";
  return hour >= MIDDAY_HOUR && hour < EVENING_HOUR ? "Mittags" : "Abends";
}

export const modeName = (mode: number | null) => (mode === null ? null : (MODE_NAMES[mode] ?? null));

/** "1:38". */
export function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export const formatDayCount = (days: number) => `${days} ${days === 1 ? "Tag" : "Tage"}`;

/** The brushings of each day, in the order they happened. */
export function sessionsByDay(sessions: BrushingSession[]) {
  const byDay = new Map<string, BrushingSession[]>();
  for (const session of [...sessions].sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
    byDay.set(session.day, [...(byDay.get(session.day) ?? []), session]);
  }
  return byDay;
}

export const countOn = (byDay: Map<string, BrushingSession[]>, day: string) => byDay.get(day)?.length ?? 0;

/** Days in a row with enough brushings, ending yesterday. Today counts once it is complete. */
export function brushingStreak(byDay: Map<string, BrushingSession[]>, perDay: number, today: string) {
  let streak = countOn(byDay, today) >= perDay ? 1 : 0;
  for (let day = shiftDay(today, -1); countOn(byDay, day) >= perDay; day = shiftDay(day, -1)) streak += 1;
  return streak;
}

/** Longest run of complete days among `days`, which are in calendar order. */
export function longestStreak(byDay: Map<string, BrushingSession[]>, perDay: number, days: string[]) {
  let best = 0;
  let run = 0;
  for (const day of days) {
    run = countOn(byDay, day) >= perDay ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Count, average duration and reached goals of some brushings. */
export function brushingTotals(sessions: BrushingSession[], goalSec: number) {
  const seconds = sessions.reduce((sum, session) => sum + session.durationSec, 0);
  return {
    averageSec: sessions.length === 0 ? 0 : Math.round(seconds / sessions.length),
    count: sessions.length,
    reached: sessions.filter((session) => session.durationSec >= goalSec).length,
    seconds
  };
}

/** How far a bar of one brushing is filled, and where the goal line sits, both from 0 to 1. */
export function barShare(durationSec: number, goalSec: number) {
  return { fill: Math.min(1, durationSec / (goalSec * BAR_SCALE)), goal: 1 / BAR_SCALE };
}

/** Seconds with too little, right and too much pressure, adding up to the duration. Null without pressure values. */
export function pressureSplit(session: BrushingSession) {
  if (session.highPressureSec === null || session.lowPressureSec === null) return null;
  // The brush counts the pressure times on its own, they can run a few seconds past the duration.
  const high = Math.min(session.highPressureSec, session.durationSec);
  const low = Math.min(session.lowPressureSec, session.durationSec - high);
  return { good: session.durationSec - high - low, high, low };
}

/** Range of the history that holds `day`: the last 400 days, or the month of an older day. */
export function historyRange(day: string, today: string) {
  const oldest = shiftDay(today, -(HISTORY_DAYS - 1));
  const month = monthBounds(day);
  if (month.first >= shiftDay(oldest, LEAD_DAYS)) return { from: oldest, to: today };
  return { from: shiftDay(month.first, -LEAD_DAYS), to: month.last };
}

/** True when something was brushed in the last two weeks, so Heute shows the tile without a connected brush. */
export function hasRecentBrushing(sessions: BrushingSession[], today: string) {
  const since = shiftDay(today, -(RECENT_DAYS - 1));
  return sessions.some((session) => session.day >= since);
}
