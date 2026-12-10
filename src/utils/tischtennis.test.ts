import clubSearch from "./fixtures/tischtennisClubSearch.json";
import schedule from "./fixtures/tischtennisSchedule.json";
import teams from "./fixtures/tischtennisTeams.json";
import { ALL_TEAMS_VALUE, currentSeason, formatMatchDate, readFetchedAt, normalizeClubSearch, normalizeSchedule, normalizeTeams, teamOptions, upcomingMatches } from "./tischtennis";

const CLUB = "2055064";
const NOW = new Date(2026, 11, 10, 12, 0);

describe("currentSeason", () => {
  it("switches on 1 July", () => {
    expect(currentSeason(new Date(2026, 5, 30))).toBe("25--26");
    expect(currentSeason(new Date(2026, 6, 1))).toBe("26--27");
    expect(currentSeason(new Date(2027, 0, 15))).toBe("26--27");
  });
});

describe("normalizeClubSearch", () => {
  it("reads club number, name and association", () => {
    expect(normalizeClubSearch(clubSearch)).toEqual([{ clubNumber: "2055064", name: "TTV Pleidelsheim", organization: "TTBW" }]);
  });

  it("drops rows without a number and survives other shapes", () => {
    expect(normalizeClubSearch({ data: { results: [{ clubname: "X", organization_short: "TTBW" }] } })).toEqual([]);
    expect(normalizeClubSearch(null)).toEqual([]);
    expect(normalizeClubSearch({ data: {} })).toEqual([]);
  });
});

describe("normalizeTeams", () => {
  it("reads id, name and league", () => {
    expect(normalizeTeams(teams)[1]).toEqual({ id: "3095723", league: "Erwachsenen KreisligaB, Gr.2", name: "Erwachsene II" });
  });

  it("returns an empty list when the club has no teams", () => {
    expect(normalizeTeams({ data: { data: [], error: "Es sind keine Teams verfügbar" } })).toEqual([]);
  });
});

describe("normalizeSchedule", () => {
  const matches = normalizeSchedule(schedule, CLUB);

  it("flattens the days into one list", () => {
    expect(matches).toHaveLength(8);
  });

  it("works out home and away from the club number", () => {
    const away = matches.find((match) => match.id === "16013344");
    expect(away).toMatchObject({ isHome: false, opponent: "RKV-06 Neckarweihingen", own: "TTV Pleidelsheim III", status: "scheduled" });
    const home = matches.find((match) => match.homeTeamId === "3092881" && match.status === "scheduled");
    expect(home).toMatchObject({ isHome: true, opponent: "TSG Steinheim/M.", own: "TTV Pleidelsheim" });
  });

  it("maps done meetings and converts the time to an ISO string", () => {
    const done = matches.find((match) => match.id === "16153020");
    expect(done?.status).toBe("done");
    expect(done?.date).toBe("2026-09-18T16:30:00.000Z");
  });

  it("drops broken rows, spielfrei rows and doubles", () => {
    const row = { date: "2026-12-12T09:00:00.000+00:00", meeting_id: "1", state: "scheduled", team_away: "A", team_home: "B", team_home_club_id: CLUB };
    const raw = { data: { data: { "2026-12-12": [row, row, { ...row, meeting_id: "2", team_away: "spielfrei" }, { ...row, meeting_id: "3", date: "nope" }, { meeting_id: "4" }] } } };
    expect(normalizeSchedule(raw, CLUB)).toHaveLength(1);
    expect(normalizeSchedule(undefined, CLUB)).toEqual([]);
  });
});

describe("upcomingMatches", () => {
  const matches = normalizeSchedule(schedule, CLUB);

  it("lists the next unplayed meetings oldest first", () => {
    const next = upcomingMatches(matches, NOW, null, 3);
    expect(next.map((match) => match.id)).toHaveLength(3);
    expect(next.map((match) => match.date)).toEqual([...next.map((match) => match.date)].sort());
    expect(next.every((match) => match.status === "scheduled")).toBe(true);
    expect(next[0].id).toBe("16013344");
  });

  it("keeps a meeting that is today even when it started already", () => {
    const evening = new Date("2026-12-11T21:00:00.000Z");
    expect(upcomingMatches(matches, new Date(evening.getFullYear(), evening.getMonth(), evening.getDate(), 23, 0), null, 8).some((match) => match.id === "16013344")).toBe(true);
  });

  it("filters to one team and sees home and away from that team", () => {
    const next = upcomingMatches(matches, NOW, { id: "3093485" }, 5);
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ isHome: true, opponent: "TTV Pleidelsheim II", own: "TTV Pleidelsheim" });
    // The other team of the same derby sees it from the away side.
    const derbyAway = upcomingMatches(matches, NOW, { id: "3150968" }, 5).find((match) => match.id === next[0].id);
    expect(derbyAway).toMatchObject({ isHome: false, opponent: "TTV Pleidelsheim", own: "TTV Pleidelsheim II" });
  });

  it("is empty when nothing is left", () => {
    expect(upcomingMatches(matches, new Date(2027, 5, 1), null, 5)).toEqual([]);
  });

  it("leaves out postponed meetings", () => {
    const postponed = matches.map((match) => ({ ...match, status: "postponed" as const }));
    expect(upcomingMatches(postponed, NOW, null, 5)).toEqual([]);
  });
});

describe("formatMatchDate", () => {
  it("writes weekday, date and time in the phone's time", () => {
    expect(formatMatchDate(new Date(2026, 11, 12, 18, 30).toISOString())).toBe("Sa 12.12., 18:30");
  });
});

describe("readFetchedAt", () => {
  it("reads meta.fetchedAt", () => {
    expect(readFetchedAt(schedule)).toBe("2026-12-09T22:19:26.075Z");
    expect(readFetchedAt({})).toBeNull();
    expect(readFetchedAt(null)).toBeNull();
  });
});

describe("teamOptions", () => {
  it("puts all teams first and shows the league as second line", () => {
    const options = teamOptions(normalizeTeams(teams));
    expect(options[0]).toEqual({ label: "Alle Mannschaften", value: ALL_TEAMS_VALUE });
    expect(options[1]).toEqual({ label: "Erwachsene", subtitle: "Erwachsenen Bezirksklasse, Gr.1", value: "3096497" });
  });
});
