import type { TischtennisClub, TischtennisLocation, TischtennisMatch, TischtennisMatchStatus, TischtennisTeam } from "../types";

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";
}

/** The `data` of a `{ data, meta }` answer, or the value itself. */
function unwrap(raw: unknown): unknown {
  return isRecord(raw) && "data" in raw ? raw.data : raw;
}

/** When the backend asked myTischtennis (`meta.fetchedAt`), null when the answer has none. */
export function readFetchedAt(raw: unknown): string | null {
  const meta = isRecord(raw) ? raw.meta : null;
  return isRecord(meta) && typeof meta.fetchedAt === "string" ? meta.fetchedAt : null;
}

/** Season segment of the club urls ("26--27"). The season switches on 1 July. */
export function currentSeason(now: Date): string {
  const startYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const short = (year: number) => String(year % 100).padStart(2, "0");
  return `${short(startYear)}--${short(startYear + 1)}`;
}

/** Clubs of `GET /api/search/clubs`. Rows without a name or number are dropped. */
export function normalizeClubSearch(raw: unknown): TischtennisClub[] {
  const data = unwrap(raw);
  const results = isRecord(data) && Array.isArray(data.results) ? data.results : [];
  const clubs: TischtennisClub[] = [];

  for (const row of results) {
    if (!isRecord(row)) continue;
    const club = { clubNumber: text(row.clubnr), name: text(row.clubname), organization: text(row.organization_short) };
    if (club.clubNumber && club.name && club.organization) clubs.push(club);
  }
  return clubs;
}

/** Teams of `GET /api/clubs/:organization/:clubNumber/teams`. The backend answers an empty list with an `error` text. */
export function normalizeTeams(raw: unknown): TischtennisTeam[] {
  const data = unwrap(raw);
  const rows = isRecord(data) && Array.isArray(data.data) ? data.data : [];
  const teams: TischtennisTeam[] = [];

  for (const row of rows) {
    if (!isRecord(row)) continue;
    const team = { id: text(row.team_id), league: text(row.league_name), name: text(row.team_name) };
    if (team.id && team.name) teams.push(team);
  }
  return teams;
}

const DONE_STATES = ["done", "completed", "complete", "finished", "beendet", "gespielt"];
const POSTPONED_STATES = ["postponed", "cancelled", "canceled", "verlegt", "abgesagt"];

function matchStatus(state: unknown, live: unknown): TischtennisMatchStatus {
  const normalized = text(state).toLowerCase();
  if (live === true || normalized === "live" || normalized === "running") return "live";
  if (DONE_STATES.includes(normalized)) return "done";
  if (POSTPONED_STATES.includes(normalized)) return "postponed";
  // "scheduled", "open", "planned" and anything unknown: a meeting counts as open until the backend says it is done.
  return "scheduled";
}

/** The hall of a meeting, undefined when the backend names none. */
function readLocation(value: unknown): TischtennisLocation | undefined {
  if (!isRecord(value)) return undefined;
  const location = { city: text(value.city), hall: text(value.label), street: text(value.street), zip: text(value.zip) };
  return location.city || location.hall || location.street ? location : undefined;
}

/** The meetings of a schedule answer: `data.data` maps each day (`2026-12-12`) to its meetings, next to an empty `meetings`. */
function meetingRows(raw: unknown): RawRecord[] {
  const data = unwrap(raw);
  const days = isRecord(data) ? data.data : null;
  if (!isRecord(days)) return [];
  return Object.values(days).flatMap((day) => (Array.isArray(day) ? day.filter(isRecord) : []));
}

/**
 * Meetings of `GET /api/clubs/:organization/:clubNumber/schedule`, seen from the club: our side is the one with the
 * club number. Rows without id, date or team names and "spielfrei" rows are dropped, doubles are merged.
 */
export function normalizeSchedule(raw: unknown, clubNumber: string): TischtennisMatch[] {
  const seen = new Set<string>();
  const matches: TischtennisMatch[] = [];

  for (const row of meetingRows(raw)) {
    const id = text(row.meeting_id);
    const date = text(row.date);
    const home = text(row.team_home);
    const away = text(row.team_away);
    if (!id || seen.has(id) || Number.isNaN(new Date(date).getTime()) || !home || !away) continue;
    if (`${home} ${away}`.toLowerCase().includes("spielfrei")) continue;

    seen.add(id);
    const isHome = text(row.team_home_club_id) === clubNumber;
    matches.push({
      away,
      awayTeamId: text(row.team_away_id),
      date: new Date(date).toISOString(),
      home,
      homeTeamId: text(row.team_home_id),
      id,
      isHome,
      league: text(row.league_name),
      location: readLocation(row.location),
      opponent: isHome ? away : home,
      own: isHome ? home : away,
      status: matchStatus(row.state, row.live)
    });
  }
  return matches;
}

function startOfLocalDay(now: Date) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

/** Seen from one team: its side, not the club's. */
export function forTeam(match: TischtennisMatch, teamId: string): TischtennisMatch {
  const isHome = match.homeTeamId === teamId;
  return { ...match, isHome, opponent: isHome ? match.away : match.home, own: isHome ? match.home : match.away };
}

/** The next meetings, oldest first: not played, not postponed, today or later, optionally of one team only. */
export function upcomingMatches(matches: TischtennisMatch[], now: Date, team: { id: string } | null, limit: number): TischtennisMatch[] {
  const from = startOfLocalDay(now);

  return matches
    .filter((match) => (match.status === "scheduled" || match.status === "live") && new Date(match.date).getTime() >= from)
    .filter((match) => !team || match.homeTeamId === team.id || match.awayTeamId === team.id)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limit)
    .map((match) => (team ? forTeam(match, team.id) : match));
}

const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const MONTHS_SHORT = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const DAY_MS = 24 * 60 * 60 * 1000;

function two(number: number) {
  return String(number).padStart(2, "0");
}

/** Pieces of a meeting time in the phone's time, for the date tile and the ticket: "Sa", "12", "Dez", "12.12.", "18:30". */
export function matchDateParts(value: string) {
  const date = new Date(value);
  return {
    date: `${two(date.getDate())}.${two(date.getMonth() + 1)}.`,
    day: String(date.getDate()),
    month: MONTHS_SHORT[date.getMonth()],
    time: `${two(date.getHours())}:${two(date.getMinutes())}`,
    weekday: WEEKDAYS[date.getDay()]
  };
}

/** "Heute", "Morgen" or "Nächstes Spiel": the label on top of the ticket. */
export function nextMatchLabel(value: string, now: Date): string {
  const days = Math.round((startOfLocalDay(new Date(value)) - startOfLocalDay(now)) / DAY_MS);
  if (days === 0) return "Heute";
  if (days === 1) return "Morgen";
  return "Nächstes Spiel";
}

/** Home or away with the start time, e.g. "Heim, 18:30". */
export function matchPlace(match: Pick<TischtennisMatch, "date" | "isHome">): string {
  return `${match.isHome ? "Heim" : "Auswärts"}, ${matchDateParts(match.date).time}`;
}

type MatchMonth = { key: string; matches: TischtennisMatch[]; title: string };

/** Meetings grouped by month, in their order. A month of another year than `now` carries the year ("Januar 2027"). */
export function groupByMonth(matches: TischtennisMatch[], now: Date): MatchMonth[] {
  const months: MatchMonth[] = [];
  for (const match of matches) {
    const date = new Date(match.date);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const last = months[months.length - 1];
    if (last?.key === key) {
      last.matches.push(match);
      continue;
    }
    const title = date.getFullYear() === now.getFullYear() ? MONTHS[date.getMonth()] : `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
    months.push({ key, matches: [match], title });
  }
  return months;
}

/** Value of the "all teams" row in the team lists. */
export const ALL_TEAMS_VALUE = "all";

/** Rows of a team picker: "Alle Mannschaften" first, then the teams with their league. */
export function teamOptions(teams: TischtennisTeam[]): { label: string; subtitle?: string; value: string }[] {
  return [{ label: "Alle Mannschaften", value: ALL_TEAMS_VALUE }, ...teams.map((team) => ({ label: team.name, subtitle: team.league || undefined, value: team.id }))];
}
