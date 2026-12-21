import { fireEvent, screen } from "@testing-library/react-native";
import { useTischtennisStore } from "../../store/tischtennis.store";
import { createTestQueryClient, renderWithProviders } from "../../test/render";
import { TischtennisCalendarSheet } from "./TischtennisCalendarSheet";

const CLUB = { clubNumber: "2055064", name: "TTV Pleidelsheim", organization: "TTBW" };

beforeEach(() => {
  useTischtennisStore.getState().clear();
  useTischtennisStore.getState().setClub(CLUB);
});

function renderSheet() {
  const queryClient = createTestQueryClient();
  queryClient.setQueryDefaults(["tischtennis"], { staleTime: Infinity });
  queryClient.setQueryData(["tischtennis", "teams", CLUB.organization, CLUB.clubNumber], [{ id: "1", league: "Bezirksklasse", name: "Erwachsene" }]);
  renderWithProviders(<TischtennisCalendarSheet club={CLUB} onClose={jest.fn()} />, { queryClient });
}

const chosen = () => useTischtennisStore.getState().calendarTeams;

describe("TischtennisCalendarSheet", () => {
  it("switches a team on, changes its color and switches it off", () => {
    renderSheet();
    expect(screen.queryByLabelText("Farbe für Erwachsene")).toBeNull();

    fireEvent.press(screen.getByLabelText("Erwachsene im Kalender"));
    expect(chosen()).toEqual([{ color: "TEAL", id: "1", name: "Erwachsene" }]);

    fireEvent.press(screen.getByLabelText("Pflaume"));
    expect(chosen()[0].color).toBe("PLUM");

    fireEvent.press(screen.getByLabelText("Erwachsene im Kalender"));
    expect(chosen()).toEqual([]);
  });
});
