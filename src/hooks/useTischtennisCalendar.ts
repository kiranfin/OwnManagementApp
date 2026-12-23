import { useMemo } from "react";
import { useTischtennisStore } from "../store/tischtennis.store";
import { matchesToTodos } from "../utils/tischtennisCalendar";
import { useCalendarTeams } from "./useCalendarTeams";
import { useClubSchedule } from "./useTischtennis";

/**
 * The matches of the teams chosen for the calendar as read only entries, empty without a club or a chosen team. A failed
 * load only means there are no matches, it never becomes an error of the todos.
 */
export function useTischtennisCalendar() {
  const club = useTischtennisStore((state) => state.club);
  const chosen = useCalendarTeams();
  const active = Boolean(club && chosen.length);
  const matches = useClubSchedule(active).data?.matches;

  return useMemo(() => (active && matches ? matchesToTodos(matches, chosen) : []), [active, matches, chosen]);
}
