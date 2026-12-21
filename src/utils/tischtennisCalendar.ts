import { TagColor, TischtennisCalendarTeam, TischtennisMatch, TischtennisTeam, Todo } from "../types";
import { forTeam } from "./tischtennis";

// Grün, Senf and Stein come last: in the calendar they already mean Uni / Work, Side and Samsung.
const COLOR_ORDER: TagColor[] = ["TEAL", "PLUM", "RED", "BLUE", "AMBER", "GREEN", "STONE"];

/** The color of a newly switched on team: the first one not used yet, else the first of the order. */
export function nextTeamColor(chosen: TischtennisCalendarTeam[]): TagColor {
  return COLOR_ORDER.find((color) => !chosen.some((team) => team.color === color)) ?? COLOR_ORDER[0];
}

function toTodo(match: TischtennisMatch, team: TischtennisCalendarTeam): Todo {
  const seen = forTeam(match, team.id);
  return {
    allDay: false,
    area: "PERSONAL",
    calendarEnabled: false,
    category: null,
    color: team.color,
    completedAt: null,
    description: null,
    endAt: null,
    id: `tischtennis:${match.id}`,
    match: { isHome: seen.isHome, league: match.league, location: match.location, team: team.name },
    priorityLane: "MAIN",
    reminderAt: null,
    reminderEnabled: false,
    source: "tischtennis",
    startAt: match.date,
    status: "OPEN",
    title: seen.opponent
  };
}

/**
 * The chosen teams' meetings as read only calendar entries. Postponed and cancelled ones are left out. A meeting of two
 * chosen teams gives one entry, seen from the team that comes first in the selection.
 */
export function matchesToTodos(matches: TischtennisMatch[], chosen: TischtennisCalendarTeam[]): Todo[] {
  return matches.flatMap((match) => {
    if (match.status === "postponed") return [];
    const team = chosen.find((entry) => entry.id === match.homeTeamId || entry.id === match.awayTeamId);
    return team ? [toTodo(match, team)] : [];
  });
}

/**
 * Team ids are expected to change with the season, so a saved id that is no longer in the team list is matched again by
 * name. Teams without a match are kept as they are. Returns the same array when nothing changed.
 */
export function resolveCalendarTeams(saved: TischtennisCalendarTeam[], teams: TischtennisTeam[]): TischtennisCalendarTeam[] {
  let changed = false;
  const resolved = saved.map((entry) => {
    if (teams.some((team) => team.id === entry.id)) return entry;
    const successor = teams.find((team) => team.name === entry.name);
    if (!successor) return entry;
    changed = true;
    return { ...entry, id: successor.id };
  });
  return changed ? resolved : saved;
}
