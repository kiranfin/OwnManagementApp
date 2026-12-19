import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { financeApi } from "../../api/finance.api";
import { renderWithProviders as render } from "../../test/render";
import { ScalableConnectSheet } from "./ScalableConnectSheet";

jest.mock("../../hooks/useReducedMotion", () => ({ useReducedMotion: () => false }));
jest.mock("../../api/finance.api", () => ({ financeApi: { pollScalableLogin: jest.fn(), startScalableLogin: jest.fn() } }));

const start = financeApi.startScalableLogin as jest.Mock;
const poll = financeApi.pollScalableLogin as jest.Mock;
const login = { code: "WXKD-7RQM", expiresAt: new Date(Date.now() + 600_000).toISOString(), loginId: "c1", url: "https://example.org/device" };

const open = () => render(<ScalableConnectSheet onClose={jest.fn()} visible />);

beforeEach(() => {
  start.mockReset();
  poll.mockReset().mockResolvedValue({ status: "waiting" });
});

describe("ScalableConnectSheet", () => {
  it("stays on the first step with a busy button while the login starts, then shows the code", async () => {
    let resolveStart: (value: typeof login) => void = () => undefined;
    start.mockReturnValue(new Promise((resolve) => (resolveStart = resolve)));
    open();

    fireEvent.press(screen.getByRole("button", { name: "Ist eingeschaltet, weiter" }));
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Agentic Investing einschalten")).toBeOnTheScreen();

    await act(async () => resolveStart(login));
    await waitFor(() => expect(screen.getByText("WXKD-7RQM")).toBeOnTheScreen());
  });

  it("shows why the login did not start and lets the person try again", async () => {
    start.mockRejectedValueOnce(new Error("Der Scalable Login ließ sich nicht starten."));
    open();

    fireEvent.press(screen.getByRole("button", { name: "Ist eingeschaltet, weiter" }));
    await waitFor(() => expect(screen.getByText("Der Scalable Login ließ sich nicht starten.")).toBeOnTheScreen());

    start.mockResolvedValueOnce(login);
    fireEvent.press(screen.getByRole("button", { name: "Ist eingeschaltet, weiter" }));
    await waitFor(() => expect(screen.getByText("WXKD-7RQM")).toBeOnTheScreen());
  });
});
