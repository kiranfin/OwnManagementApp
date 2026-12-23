import { useTischtennisStore } from "./tischtennis.store";

const CLUB = { clubNumber: "2055064", name: "TTV Pleidelsheim", organization: "TTBW" };
const TEAM = { color: "TEAL", id: "1", name: "Erwachsene" } as const;

beforeEach(() => {
  useTischtennisStore.getState().clear();
  useTischtennisStore.getState().setClub(CLUB);
});

describe("calendar teams", () => {
  it("adds, recolors in place and removes a team", () => {
    const { removeCalendarTeam, setCalendarTeam } = useTischtennisStore.getState();
    setCalendarTeam(TEAM);
    setCalendarTeam({ color: "PLUM", id: "2", name: "Erwachsene II" });
    setCalendarTeam({ ...TEAM, color: "RED" });

    expect(useTischtennisStore.getState().calendarTeams.map((team) => `${team.id} ${team.color}`)).toEqual(["1 RED", "2 PLUM"]);

    removeCalendarTeam("1");
    expect(useTischtennisStore.getState().calendarTeams.map((team) => team.id)).toEqual(["2"]);
  });

  it("clears the selection with another club, not with the same one", () => {
    useTischtennisStore.getState().setCalendarTeam(TEAM);
    useTischtennisStore.getState().setClub(CLUB);
    expect(useTischtennisStore.getState().calendarTeams).toHaveLength(1);

    useTischtennisStore.getState().setClub({ ...CLUB, clubNumber: "1" });
    expect(useTischtennisStore.getState().calendarTeams).toEqual([]);
  });
});
