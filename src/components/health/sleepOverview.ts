import { SleepNight } from "../../types";
import { sleepByDay } from "../../utils/sleep";

/** Everything the Schlaf views need, built once by the screen. */
export type SleepOverview = {
  /** Epoch ms of the next alarm of the clock app, for the marker and the wake note of the latest night. */
  alarmAt: number | null;
  byDay: Map<string, SleepNight>;
  /** The shown wake day. */
  day: string;
  goalMin: number;
  /** All nights of the loaded range, ignored ones included (they can be brought back). */
  nights: SleepNight[];
  today: string;
};

export function buildSleepOverview(nights: SleepNight[], day: string, goalMin: number, today: string, alarmAt: number | null): SleepOverview {
  return { alarmAt, byDay: sleepByDay(nights), day, goalMin, nights, today };
}
