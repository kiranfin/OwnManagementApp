/** The parts of the MyTTR Tracker backend answers (`{ data, meta }`) that this app reads. */

import type { UserColor } from "./tag";

/** One result of `GET /api/search/clubs`. */
export type TischtennisClub = {
  /** Club number (`clubnr`). */
  clubNumber: string;
  name: string;
  /** Association short name (`organization_short`, e.g. "TTBW"), part of every club url. */
  organization: string;
};

/** A team of the club in the running season. */
export type TischtennisTeam = {
  id: string;
  league: string;
  name: string;
};

/** Where a meeting is played. */
export type TischtennisLocation = { city: string; hall: string; street: string; zip: string };

/** A team whose matches show up in the calendar, with its color there. Stored on the phone. */
export type TischtennisCalendarTeam = { color: UserColor; id: string; name: string };

/** The match behind a calendar entry, seen from the own team. */
export type CalendarMatch = { isHome: boolean; league: string; location?: TischtennisLocation; team: string };

export type TischtennisMatchStatus = "done" | "live" | "postponed" | "scheduled";

/** One club meeting from the schedule, seen from the club (and optionally one of its teams). */
export type TischtennisMatch = {
  awayTeamId: string;
  /** ISO time of the start. */
  date: string;
  home: string;
  homeTeamId: string;
  id: string;
  /** Our side plays at home. */
  isHome: boolean;
  league: string;
  /** Missing when the backend has none, and in schedules cached before 0.28.0. */
  location?: TischtennisLocation;
  /** Name of our team. */
  own: string;
  /** Name of the other team. */
  opponent: string;
  status: TischtennisMatchStatus;
  away: string;
};
