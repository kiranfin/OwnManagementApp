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
  /** Minutes taken off a phone night for falling asleep, so the phone's estimate can be compared with a watch. */
  latencyMin: number;
  /** All nights of the loaded range, ignored ones included (they can be brought back). */
  nights: SleepNight[];
  today: string;
};

export function buildSleepOverview(nights: SleepNight[], day: string, goalMin: number, latencyMin: number, today: string, alarmAt: number | null): SleepOverview {
  return { alarmAt, byDay: sleepByDay(nights), day, goalMin, latencyMin, nights, today };
}
