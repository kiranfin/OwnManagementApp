/**
 * The parts of the CoC Tracker backend answers (`/v1/players`, `/v1/clans/:tag/war`, `/v1/clans/:tag/cwl`) that this app
 * reads. Every answer carries `fetchedAt` (ISO), the time the backend asked Supercell.
 */
export type CocWarState = "notInWar" | "preparation" | "inWar" | "warEnded";

type CocLeagueRef = { name: string };

export type CocPlayer = {
  clan: { name: string; tag: string } | null;
  fetchedAt: string;
  league: CocLeagueRef | null;
  /** The ranked league system, `league` is only the old field. */
  leagueTier: CocLeagueRef | null;
  name: string;
  tag: string;
  townHallLevel: number;
  trophies: number;
};

export type CocWarMember = {
  /** One entry per attack already made. */
  attacks: unknown[];
  tag: string;
};

export type CocWarSide = {
  destructionPercentage: number;
  members: CocWarMember[];
  name: string;
  stars: number;
  tag: string;
};

export type CocWar = {
  attacksPerMember: number;
  clan: CocWarSide;
  endTime: string | null;
  fetchedAt: string;
  opponent: CocWarSide;
  startTime: string | null;
  state: CocWarState;
  teamSize: number;
};

type CocCwlPointer = { round: number; warTag: string };

export type CocCwl = {
  /** War of the clan in the running round (state `inWar`). */
  current: CocCwlPointer | null;
  fetchedAt: string;
  /** War of the clan in preparation. */
  next: CocCwlPointer | null;
};

/** The war to show: a normal war or the current CWL war (`cwlRound` is set then). `null` stands for "no war". */
export type CocWarResult = { cwlRound: number | null; war: CocWar };
