import { QueryClient, QueryKey } from "@tanstack/react-query";
import { BrushingAnswer, BrushingInput, BrushingSession } from "../types";

/** Cached lists of brushings look like ["nutrition", userId, "brushing", from, to]. */
export const brushingKey = (userId: string | undefined, from: string, to: string) => ["nutrition", userId, "brushing", from, to] as const;

function cachedRanges(queryClient: QueryClient, userId: string) {
  return queryClient
    .getQueriesData<BrushingSession[]>({ queryKey: ["nutrition", userId, "brushing"] })
    .filter((entry): entry is [QueryKey, BrushingSession[]] => entry[1] !== undefined);
}

function insideRange(key: QueryKey, day: string) {
  const [, , , from, to] = key;
  return typeof from === "string" && typeof to === "string" && day >= from && day <= to;
}

/** The brushing as the lists show it before the backend answered, under its `clientId` as id. */
export function sessionFromInput(input: BrushingInput): BrushingSession {
  return {
    avgPressureMn: input.avgPressureMn ?? null,
    batteryEnd: input.batteryEnd ?? null,
    clientId: input.clientId,
    day: input.day,
    durationSec: input.durationSec,
    highPressureSec: input.highPressureSec ?? null,
    id: input.clientId,
    lowPressureSec: input.lowPressureSec ?? null,
    maxPressureMn: input.maxPressureMn ?? null,
    mode: input.mode ?? null,
    source: input.source,
    startedAt: input.startedAt
  };
}

/** Puts a brushing into every cached range that holds its day, replacing the one with the same `clientId`. */
export function putSessionInCache(queryClient: QueryClient, userId: string, session: BrushingSession) {
  for (const [key, sessions] of cachedRanges(queryClient, userId)) {
    if (!insideRange(key, session.day)) continue;
    const known = sessions.find((entry) => entry.clientId === session.clientId);
    // The optimistic entry only has a temporary id, it must not replace a real one that is known already.
    const next = known && session.id === session.clientId ? { ...session, id: known.id } : session;
    const others = sessions.filter((entry) => entry.clientId !== session.clientId);
    queryClient.setQueryData<BrushingSession[]>(key, [...others, next].sort((a, b) => a.startedAt.localeCompare(b.startedAt)));
  }
}

/** Takes a brushing out of every cached range, found by its id or `clientId`. */
export function removeSessionFromCache(queryClient: QueryClient, userId: string, id: string) {
  const matches = (entry: BrushingSession) => entry.id === id || entry.clientId === id;
  for (const [key, sessions] of cachedRanges(queryClient, userId)) {
    if (sessions.some(matches)) queryClient.setQueryData<BrushingSession[]>(key, sessions.filter((entry) => !matches(entry)));
  }
}

/** Brings the cached lists in line with what the backend made of a new brushing. */
export function applyBrushingAnswer(queryClient: QueryClient, userId: string, input: BrushingInput, answer: BrushingAnswer) {
  if (answer.replacedId) removeSessionFromCache(queryClient, userId, answer.replacedId);
  if (!answer.session) {
    removeSessionFromCache(queryClient, userId, input.clientId);
    return;
  }
  putSessionInCache(queryClient, userId, answer.session);
}
