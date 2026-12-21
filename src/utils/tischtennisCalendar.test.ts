import { TischtennisCalendarTeam, TischtennisMatch } from "../types";
import { matchesToTodos, nextTeamColor, resolveCalendarTeams } from "./tischtennisCalendar";

const FIRST: TischtennisCalendarTeam = { color: "TEAL", id: "1", name: "Erwachsene" };
const SECOND: TischtennisCalendarTeam = { color: "PLUM", id: "3", name: "Erwachsene II" };

function match(overrides: Partial<TischtennisMatch> = {}): TischtennisMatch {
  return {
    away: "TSV Asperg",
    awayTeamId: "2",
    date: "2027-01-09T18:00:00.000Z",
    home: "TTV Pleidelsheim",
    homeTeamId: "1",
    id: "m1",
    isHome: true,
    league: "Bezirksklasse",
    opponent: "TSV Asperg",
    own: "TTV Pleidelsheim",
    status: "scheduled",
    ...overrides
  };
}

describe("matchesToTodos", () => {
  it("makes a read only entry in the team color, titled with the opponent", () => {
    expect(matchesToTodos([match()], [FIRST])).toEqual([
      expect.objectContaining({
        color: "TEAL",
        endAt: null,
        id: "tischtennis:m1",
        match: { isHome: true, league: "Bezirksklasse", location: undefined, team: "Erwachsene" },
        source: "tischtennis",
        startAt: "2027-01-09T18:00:00.000Z",
        title: "TSV Asperg"
      })
    ]);
  });

  it("keeps only the chosen teams and leaves postponed meetings out", () => {
    const matches = [match(), match({ homeTeamId: "9", id: "other" }), match({ id: "off", status: "postponed" }), match({ id: "played", status: "done" })];

    expect(matchesToTodos(matches, [FIRST]).map((todo) => todo.id)).toEqual(["tischtennis:m1", "tischtennis:played"]);
  });

  it("sees the meeting from the chosen team", () => {
    const away = match({ away: "TTV Pleidelsheim II", awayTeamId: "3", home: "TSV Asperg", homeTeamId: "8" });

    expect(matchesToTodos([away], [SECOND])[0]).toMatchObject({ color: "PLUM", match: { isHome: false }, title: "TSV Asperg" });
  });

  it("gives one entry when two chosen teams of the club play each other", () => {
    const derby = match({ away: "TTV Pleidelsheim II", awayTeamId: "3" });

    expect(matchesToTodos([derby], [SECOND, FIRST])).toEqual([expect.objectContaining({ color: "PLUM", title: "TTV Pleidelsheim" })]);
  });

  it("follows a moved match", () => {
    const moved = match({ date: "2027-01-16T18:00:00.000Z" });

    expect(matchesToTodos([moved], [FIRST])[0]).toMatchObject({ id: "tischtennis:m1", startAt: "2027-01-16T18:00:00.000Z" });
  });
});

describe("nextTeamColor", () => {
  it("takes the first free color, the ones the calendar already uses last", () => {
    expect(nextTeamColor([])).toBe("TEAL");
    expect(nextTeamColor([FIRST, SECOND])).toBe("RED");
    expect(nextTeamColor([{ ...FIRST, color: "PLUM" }])).toBe("TEAL");
  });
});

describe("resolveCalendarTeams", () => {
  it("finds a team of a new season again by its name", () => {
    expect(resolveCalendarTeams([FIRST], [{ id: "50", league: "", name: "Erwachsene" }])).toEqual([{ ...FIRST, id: "50" }]);
  });

  it("returns the same array while nothing changed, also for unknown teams", () => {
    const saved = [FIRST];

    expect(resolveCalendarTeams(saved, [{ id: "1", league: "", name: "Erwachsene" }])).toBe(saved);
    expect(resolveCalendarTeams(saved, [])).toBe(saved);
  });
});
