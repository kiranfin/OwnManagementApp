/** The parts of the MyTTR Tracker backend answers (`{ data, meta }`) that this app reads. */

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
  /** Name of our team. */
  own: string;
  /** Name of the other team. */
  opponent: string;
  status: TischtennisMatchStatus;
  away: string;
};
