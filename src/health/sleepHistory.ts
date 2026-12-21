import { QueryClient } from "@tanstack/react-query";
import { nutritionApi } from "../api/nutrition.api";
import { createTempId } from "../offline/tempId";
import { SleepNight, SleepNightInput } from "../types";
import { shiftDay, todayDay } from "../utils/nutritionDay";
import { nightWindow } from "../utils/sleepDetect";
import { readSleepSessions } from "./healthConnect";
import { saveNight } from "./sleepSave";
import { nightFromSessions, SessionLike } from "./sleepSessions";

/**
 * How far back the import looks. Health Connect only lets an app read the 30 days before it was first allowed to read, and
 * Samsung Health writes the nights of the last weeks, so more would come back empty.
 */
export const HISTORY_DAYS = 30;
/** How far back a Samsung Health file is taken over. A year is plenty, and the backend answers at most 400 days at once. */
export const FILE_DAYS = 365;
const MS_PER_MIN = 60_000;

type HistoryContext = { latencyMin: number; queryClient: QueryClient; token: string; userId: string };
type ImportResult = { found: number; saved: number };

/** The phone's own night of the same day, kept as the estimate next to the watch night that replaces it. */
function withPhoneEstimate(input: SleepNightInput, phoneNight: SleepNight | undefined, latencyMin: number): SleepNightInput {
  if (phoneNight?.source !== "PHONE") return input;
  return { ...input, phoneBedAt: new Date(Date.parse(phoneNight.bedAt) - latencyMin * MS_PER_MIN).toISOString(), phoneWakeAt: phoneNight.wakeAt };
}

/**
 * Works the nights of the last `days` days out of the sessions and saves the ones that are not stored as a watch night yet. A
 * phone estimate of the same day is kept next to the watch night. Corrected and ignored nights stay as they are. Resolves to
 * the nights the sessions hold in total (`found`, 0 means Samsung Health or the watch never wrote any, which is a setting and
 * not an empty week) and to the nights saved.
 */
async function saveNightsOf(sessions: SessionLike[], days: number, { latencyMin, queryClient, token, userId }: HistoryContext): Promise<ImportResult> {
  const last = todayDay();
  const first = shiftDay(last, -(days - 1));
  const stored = new Map((await nutritionApi.sleep(token, first, last)).map((night) => [night.day, night]));
  let found = 0;
  let saved = 0;

  for (let offset = 0; offset < days; offset += 1) {
    const day = shiftDay(first, offset);
    const known = stored.get(day);
    const { from, to } = nightWindow(day);
    const night = nightFromSessions(sessions, from, to, createTempId());
    if (!night) continue;
    found += 1;
    if (known?.corrected || known?.ignored || known?.source === "HEALTH_CONNECT") continue;
    const error = await saveNight(queryClient, token, userId, day, withPhoneEstimate(night, known, latencyMin));
    // A refused night is skipped, the import can be run again.
    if (error) console.warn("Nacht konnte nicht übernommen werden", day, error);
    else saved += 1;
  }
  return { found, saved };
}

/** Takes the nights of the last 30 days from Health Connect (Samsung Health, a watch or a ring). */
export async function importSleepHistory(context: HistoryContext) {
  const last = todayDay();
  const sessions = await readSleepSessions(nightWindow(shiftDay(last, -(HISTORY_DAYS - 1))).from, nightWindow(last).to);
  return saveNightsOf(sessions, HISTORY_DAYS, context);
}

/** Takes the nights of the last year from the sessions of a Samsung Health export file, the same way as from Health Connect. */
export function importSleepFile(sessions: SessionLike[], context: HistoryContext) {
  return saveNightsOf(sessions, FILE_DAYS, context);
}
