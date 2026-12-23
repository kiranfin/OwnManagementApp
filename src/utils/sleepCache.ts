import { QueryClient, QueryKey } from "@tanstack/react-query";
import { SleepNight, SleepNightInput } from "../types";

/** Cached lists of nights look like ["nutrition", userId, "sleep", from, to]. */
export const sleepKey = (userId: string | undefined, from: string, to: string) => ["nutrition", userId, "sleep", from, to] as const;

function cachedRanges(queryClient: QueryClient, userId: string) {
  return queryClient.getQueriesData<SleepNight[]>({ queryKey: ["nutrition", userId, "sleep"] }).filter((entry): entry is [QueryKey, SleepNight[]] => entry[1] !== undefined);
}

function insideRange(key: QueryKey, day: string) {
  const [, , , from, to] = key;
  return typeof from === "string" && typeof to === "string" && day >= from && day <= to;
}

/** The night as the list shows it before the backend answered. */
export function nightFromInput(day: string, input: SleepNightInput): SleepNight {
  return {
    asleepMin: input.asleepMin,
    awakenings: input.awakenings,
    awakeMin: input.awakeMin,
    bedAt: input.bedAt,
    confidence: input.confidence,
    corrected: input.corrected === true || input.ignored === true,
    day,
    firstApp: input.firstApp ?? null,
    ignored: input.ignored === true,
    phoneBedAt: input.phoneBedAt ?? null,
    phoneWakeAt: input.phoneWakeAt ?? null,
    preSleepApps: input.preSleepApps ?? null,
    preSleepMin: input.preSleepMin ?? null,
    source: input.source,
    stages: input.stages ?? null,
    wakeAt: input.wakeAt
  };
}

/** Puts a night into every cached range that holds its day, replacing the night of that day. */
export function putNightInCache(queryClient: QueryClient, userId: string, night: SleepNight) {
  for (const [key, nights] of cachedRanges(queryClient, userId)) {
    if (!insideRange(key, night.day)) continue;
    queryClient.setQueryData<SleepNight[]>(key, [...nights.filter((entry) => entry.day !== night.day), night].sort((a, b) => a.day.localeCompare(b.day)));
  }
}

/** Takes the night of a day out of every cached range. */
export function removeNightFromCache(queryClient: QueryClient, userId: string, day: string) {
  for (const [key, nights] of cachedRanges(queryClient, userId)) {
    if (nights.some((entry) => entry.day === day)) queryClient.setQueryData<SleepNight[]>(key, nights.filter((entry) => entry.day !== day));
  }
}
