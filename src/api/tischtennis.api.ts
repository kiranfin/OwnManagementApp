import { TT_API_URL } from "../config/externalServices";
import { TischtennisClub, TischtennisTeam } from "../types";
import { normalizeClubSearch, normalizeTeams } from "../utils/tischtennis";
import { externalRequest } from "./externalClient";

const SEARCH_PAGE_SIZE = 8;

function segment(value: string) {
  return encodeURIComponent(value);
}

/**
 * Calls of the MyTTR Tracker backend. No `x-tt-relay` header: the server then asks myTischtennis with its own budget,
 * so callers keep requests rare (long stale times, no polling).
 */
export const tischtennisApi = {
  /** Raw answer, the schedule is normalized by the hook so the cache stays small. */
  clubSchedule: (organization: string, clubNumber: string, season: string, signal?: AbortSignal) =>
    externalRequest<unknown>(TT_API_URL, `/api/clubs/${segment(organization)}/${segment(clubNumber)}/schedule?season=${segment(season)}`, { signal }),
  clubTeams: async (organization: string, clubNumber: string, signal?: AbortSignal): Promise<TischtennisTeam[]> =>
    normalizeTeams(await externalRequest<unknown>(TT_API_URL, `/api/clubs/${segment(organization)}/${segment(clubNumber)}/teams`, { signal })),
  searchClubs: async (query: string, signal?: AbortSignal): Promise<TischtennisClub[]> =>
    normalizeClubSearch(await externalRequest<unknown>(TT_API_URL, `/api/search/clubs?q=${segment(query)}&page=1&pagesize=${SEARCH_PAGE_SIZE}`, { signal }))
};
