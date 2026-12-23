import { useEffect, useMemo } from "react";
import { useTischtennisStore } from "../store/tischtennis.store";
import { resolveCalendarTeams } from "../utils/tischtennisCalendar";
import { useClubTeams } from "./useTischtennis";

/** The teams chosen for the calendar. New team ids of a new season are matched by name and saved. */
export function useCalendarTeams() {
  const club = useTischtennisStore((state) => state.club);
  const chosen = useTischtennisStore((state) => state.calendarTeams);
  const replace = useTischtennisStore((state) => state.replaceCalendarTeams);
  const teams = useClubTeams(club?.organization, club?.clubNumber, chosen.length > 0).data;
  const resolved = useMemo(() => (teams ? resolveCalendarTeams(chosen, teams) : chosen), [chosen, teams]);

  useEffect(() => {
    if (resolved !== chosen) replace(resolved);
  }, [chosen, replace, resolved]);

  return resolved;
}
