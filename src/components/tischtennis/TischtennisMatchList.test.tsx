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
  it("shows date, teams, league and the home or away pill", () => {
    render(
      <TischtennisMatchList
        matches={[
          match({}),
          match({ away: "TTV Pleidelsheim III", home: "RKV-06 Neckarweihingen", id: "m2", isHome: false, opponent: "RKV-06 Neckarweihingen", own: "TTV Pleidelsheim III" })
        ]}
      />
    );

    expect(screen.getByLabelText("Sa 12.12., 10:00, TTV Pleidelsheim gegen TSG Steinheim/M., Heimspiel, U13 Gruppe Nord")).toBeTruthy();
    expect(screen.getByText("Heim")).toBeTruthy();
    expect(screen.getByText("Auswärts")).toBeTruthy();
  });
});
