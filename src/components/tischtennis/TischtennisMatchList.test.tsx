import { screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { TischtennisMatch } from "../../types";
import { TischtennisMatchList } from "./TischtennisMatchList";

function match(overrides: Partial<TischtennisMatch>): TischtennisMatch {
  return {
    away: "TSG Steinheim/M.",
    awayTeamId: "2",
    date: new Date(2026, 11, 12, 10, 0).toISOString(),
    home: "TTV Pleidelsheim",
    homeTeamId: "1",
    id: "m1",
    isHome: true,
    league: "U13 Gruppe Nord",
    opponent: "TSG Steinheim/M.",
    own: "TTV Pleidelsheim",
    status: "scheduled",
    ...overrides
  };
}

describe("TischtennisMatchList", () => {
  it("groups by month and says opponent, home or away, time and league", () => {
    render(
      <TischtennisMatchList
        matches={[
          match({}),
          match({ away: "TTV Pleidelsheim III", date: new Date(2027, 0, 16, 18, 30).toISOString(), home: "RKV-06 Neckarweihingen", id: "m2", isHome: false, opponent: "RKV-06 Neckarweihingen", own: "TTV Pleidelsheim III" })
        ]}
        now={new Date(2026, 11, 10)}
        showLeague
      />
    );

    expect(screen.getByText("Dezember")).toBeTruthy();
    expect(screen.getByText("Januar 2027")).toBeTruthy();
    expect(screen.getByLabelText("Sa 12.12., gegen TSG Steinheim/M., Heim, 10:00, U13 Gruppe Nord")).toBeTruthy();
    expect(screen.getByLabelText("Sa 16.01., bei RKV-06 Neckarweihingen, Auswärts, 18:30, U13 Gruppe Nord")).toBeTruthy();
  });

  it("leaves the league out when one team is chosen", () => {
    render(<TischtennisMatchList matches={[match({})]} now={new Date(2026, 11, 10)} showLeague={false} />);

    expect(screen.getByLabelText("Sa 12.12., gegen TSG Steinheim/M., Heim, 10:00")).toBeTruthy();
  });
});
