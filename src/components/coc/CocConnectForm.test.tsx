import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { cocApi } from "../../api/coc.api";
import { useCocStore } from "../../store/coc.store";
import { renderWithProviders as render } from "../../test/render";
import { CocPlayer } from "../../types";
import { CocConnectForm } from "./CocConnectForm";

jest.mock("../../api/coc.api", () => ({ cocApi: { player: jest.fn() } }));

const player: CocPlayer = { clan: null, fetchedAt: "2026-12-10T08:02:00.000Z", league: null, leagueTier: null, name: "Kiran", tag: "#2PP0", townHallLevel: 16, trophies: 5120 };

beforeEach(() => {
  jest.resetAllMocks();
  useCocStore.setState({ playerTag: null });
});

describe("CocConnectForm", () => {
  it("checks the tag, shows name and Rathaus and saves after the confirmation", async () => {
    (cocApi.player as jest.Mock).mockResolvedValue(player);
    render(<CocConnectForm />);

    fireEvent.changeText(screen.getByLabelText("Spieler Tag"), "#2pp0");
    fireEvent.press(screen.getByRole("button", { name: "Prüfen" }));

    expect(await screen.findByLabelText("Gefunden: Kiran, kein Clan, Rathaus 16")).toBeTruthy();
    expect(cocApi.player).toHaveBeenCalledWith("2PP0");
    expect(useCocStore.getState().playerTag).toBeNull();

    fireEvent.press(screen.getByRole("button", { name: "Speichern" }));
    expect(useCocStore.getState().playerTag).toBe("2PP0");
  });

  it("does not send an invalid tag and says so", () => {
    render(<CocConnectForm />);

    fireEvent.changeText(screen.getByLabelText("Spieler Tag"), "ZZZZ");

    expect(screen.getByText("Das ist kein gültiger Tag.")).toBeTruthy();
    expect(cocApi.player).not.toHaveBeenCalled();
  });

  it("shows a German message when the player does not exist", async () => {
    const { ApiError } = jest.requireActual<typeof import("../../api/client")>("../../api/client");
    (cocApi.player as jest.Mock).mockRejectedValue(new ApiError("not found", 404, "notFound"));
    render(<CocConnectForm />);

    fireEvent.changeText(screen.getByLabelText("Spieler Tag"), "2PP0");
    fireEvent.press(screen.getByRole("button", { name: "Prüfen" }));

    await waitFor(() => expect(screen.getByText("Dazu gibt es keinen Eintrag in Clash of Clans.")).toBeTruthy());
  });
});
