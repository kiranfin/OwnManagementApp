import { useAuthStore } from "../store/auth.store";
import { TischtennisClub, TischtennisTeam } from "../types";
import { normalizeClubSearch, normalizeTeams } from "../utils/tischtennis";
import { apiRequest } from "./client";

const SEARCH_PAGE_SIZE = 8;
// The MyTTR backend may ask myTischtennis first, longer than the own backend usually takes.
const TT_TIMEOUT_MS = 15_000;

function segment(value: string) {
  return encodeURIComponent(value);
}

/**
 * Calls of the MyTTR Tracker backend, passed through by the own backend. It asks myTischtennis with its own budget,
 * so callers keep requests rare (long stale times, no polling).
 */
function get(path: string, signal?: AbortSignal) {
  return apiRequest<unknown>(`/tischtennis${path}`, { signal, timeoutMs: TT_TIMEOUT_MS, token: useAuthStore.getState().accessToken });
}

export const tischtennisApi = {
  /** Raw answer, the schedule is normalized by the hook so the cache stays small. */
  clubSchedule: (organization: string, clubNumber: string, season: string, signal?: AbortSignal) =>
    get(`/clubs/${segment(organization)}/${segment(clubNumber)}/schedule?season=${segment(season)}`, signal),
  clubTeams: async (organization: string, clubNumber: string, signal?: AbortSignal): Promise<TischtennisTeam[]> =>
    normalizeTeams(await get(`/clubs/${segment(organization)}/${segment(clubNumber)}/teams`, signal)),
  searchClubs: async (query: string, signal?: AbortSignal): Promise<TischtennisClub[]> =>
    normalizeClubSearch(await get(`/search/clubs?q=${segment(query)}&page=1&pagesize=${SEARCH_PAGE_SIZE}`, signal))
};
