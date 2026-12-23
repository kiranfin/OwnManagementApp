import { SleepNight } from "../../types";
import { todayDay } from "../../utils/nutritionDay";
import { averageAsleep, bedtimeSpread, formatDuration, goalGapLabel, isoToClock, regularityLabel, sleepByDay, sleepTone } from "../../utils/sleep";
import { lastDays, weekdayLong, weekdayShort } from "../../utils/steps";
import type { WeekBarDay } from "../parts/WeekBars";

const PERCENT = 100;

export type SleepWidgetView = {
  /** "Schnitt 7 h 10 min" of the nights of the week, null without any. */
  average: string | null;
  /** "7 h 25 min" asleep. */
  asleep: string;
  /** "20 min wach", or "Ohne Wachphasen". */
  awake: string;
  /** "Letzte Nacht", or "Nacht auf Montag" while the night of today is not worked out yet. */
  caption: string;
  /** "30 min unter dem Ziel". */
  goalLine: string;
  /** "92 %" of the goal, can pass 100. */
  percent: string;
  /** How regular the bedtimes of the week are, "Noch zu wenige Nächte" with fewer than three. */
  rhythm: string;
  /** Share of the goal for the bar, 0 to 100. */
  share: number;
  /** "23:10 bis 06:55". */
  times: string;
  /** The last seven wake days up to today, oldest first, dark where the night was good. */
  week: WeekBarDay[];
  weekGoal: number;
};

/** The newest night that counts (an ignored one is hidden everywhere), null without one. */
function latestNight(nights: SleepNight[]) {
  return [...sleepByDay(nights).values()].sort((a, b) => b.day.localeCompare(a.day))[0] ?? null;
}

/** What the Schlaf widget shows: the latest night against the goal and the last seven nights. Null without any night. */
export function buildSleepView(nights: SleepNight[], goalMin: number, now: Date): SleepWidgetView | null {
  const night = latestNight(nights);
  if (!night) return null;
  const today = todayDay(now);
  const byDay = sleepByDay(nights);
  const days = lastDays(today);
  const average = averageAsleep(byDay, days);

  return {
    asleep: formatDuration(night.asleepMin),
    average: average === null ? null : `Schnitt ${formatDuration(average)}`,
    awake: night.awakeMin > 0 ? `${formatDuration(night.awakeMin)} wach` : "Ohne Wachphasen",
    caption: night.day === today ? "Letzte Nacht" : `Nacht auf ${weekdayLong(night.day, today)}`,
    goalLine: goalGapLabel(night.asleepMin, goalMin),
    percent: `${Math.round((night.asleepMin / goalMin) * PERCENT)} %`,
    rhythm: regularityLabel(bedtimeSpread(days.flatMap((day) => byDay.get(day) ?? []))),
    share: Math.min(PERCENT, Math.round((night.asleepMin / goalMin) * PERCENT)),
    times: `${isoToClock(night.bedAt)} bis ${isoToClock(night.wakeAt)}`,
    week: days.map((day) => {
      const entry = byDay.get(day);
      const short = weekdayShort(day);
      return { current: day === today, letter: short.charAt(0), reached: entry ? sleepTone(entry.asleepMin, goalMin) === "good" : false, short, value: entry?.asleepMin ?? 0 };
    }),
    weekGoal: goalMin
  };
}
