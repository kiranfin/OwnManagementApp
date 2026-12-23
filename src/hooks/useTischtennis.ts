import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { tischtennisApi } from "../api/tischtennis.api";
import { useTischtennisStore } from "../store/tischtennis.store";
import { TischtennisClub, TischtennisMatch } from "../types";
import { currentSeason, normalizeSchedule, readFetchedAt, upcomingMatches } from "../utils/tischtennis";
import { useDebouncedValue } from "./useDebouncedValue";

// Every request makes the shared backend ask myTischtennis, so the lists are kept for an hour and never polled.
const STALE_MS = 60 * 60 * 1000;
const SEARCH_DEBOUNCE_MS = 400;
const MIN_SEARCH_LENGTH = 3;
// The ticket and five rows below it.
const NEXT_MATCHES_LIMIT = 6;

/** Club search from 3 characters, debounced so typing does not send a request per key. */
export function useClubSearch(text: string) {
  const query = useDebouncedValue(text.trim(), SEARCH_DEBOUNCE_MS);

  return useQuery({
    enabled: query.length >= MIN_SEARCH_LENGTH,
    queryFn: ({ signal }) => tischtennisApi.searchClubs(query, signal),
    queryKey: ["tischtennis", "search", query],
    staleTime: STALE_MS
  });
}

/** Teams of a club, for the optional team filter. */
export function useClubTeams(organization: string | undefined, clubNumber: string | undefined, enabled = true) {
  return useQuery({
    enabled: enabled && Boolean(organization && clubNumber),
    queryFn: ({ signal }) => tischtennisApi.clubTeams(organization ?? "", clubNumber ?? "", signal),
    queryKey: ["tischtennis", "teams", organization, clubNumber],
    staleTime: STALE_MS
  });
}

export type ClubSchedule = { fetchedAt: string | null; matches: TischtennisMatch[] };

/** Cache key of a club's schedule, shared by the screen, the calendar and the Todos widget. */
export const clubScheduleKey = (club: TischtennisClub | null, season: string) => ["tischtennis", "schedule", club?.organization, club?.clubNumber, season] as const;

/** The meetings of the saved club in the running season. Every caller shares one query, so there is one request per hour at most. */
export function useClubSchedule(enabled: boolean) {
  const club = useTischtennisStore((state) => state.club);
  const season = currentSeason(new Date());

  return useQuery({
    enabled: enabled && Boolean(club),
    // Only the trimmed list is kept: the answer of a whole season is about 150 KB.
    queryFn: async ({ signal }): Promise<ClubSchedule> => {
      const raw = await tischtennisApi.clubSchedule(club?.organization ?? "", club?.clubNumber ?? "", season, signal);
      return { fetchedAt: readFetchedAt(raw), matches: normalizeSchedule(raw, club?.clubNumber ?? "") };
    },
    queryKey: clubScheduleKey(club, season),
    staleTime: STALE_MS
  });
}

/** The next meetings of the saved club (and team), `now` read when the data or the filter changes. */
export function useNextMatches() {
  const club = useTischtennisStore((state) => state.club);
  const team = useTischtennisStore((state) => state.team);
  const today = new Date();
  const season = currentSeason(today);
  const day = today.toDateString();
  const schedule = useClubSchedule(true);

  const matches = schedule.data?.matches;
  // `day` makes a meeting of yesterday leave the list after midnight without a new request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const next = useMemo(() => (matches ? upcomingMatches(matches, new Date(), team, NEXT_MATCHES_LIMIT) : []), [matches, team, day]);

  return { club, fetchedAt: schedule.data?.fetchedAt ?? null, next, schedule, season, team };
}
