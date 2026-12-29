import { act, fireEvent, screen } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { Share } from "react-native";
import { useConnectCommand, useConnectStatus } from "../../hooks/useServerConnect";
import { renderWithProviders as render } from "../../test/render";
import { ConnectCommand, ConnectStatus } from "../../types";
import { ConnectCommandStep } from "./ConnectCommandStep";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn().mockResolvedValue(true) }));
jest.mock("../../hooks/useServerConnect");

const NOW = new Date("2026-12-17T13:00:00");
const command: ConnectCommand = {
  code: "7KQ4-MZ2P",
  command: "curl -fsSL https://om.example/api/agent/i/7KQ4MZ2P | sudo bash",
  connectId: "c1",
  expiresAt: new Date(NOW.getTime() + 30 * 60 * 1000).toISOString()
};

const refresh = jest.fn();
const showCommand = (value: ConnectCommand | null, extra: { creating?: boolean; failed?: boolean } = {}) =>
  jest.mocked(useConnectCommand).mockReturnValue({ command: value, creating: false, failed: false, refresh, ...extra });
const showStatus = (extra: Partial<ConnectStatus> = {}) =>
  jest.mocked(useConnectStatus).mockReturnValue({
    data: { addressMatch: null, expiresAt: command.expiresAt, failReason: null, servers: [], stage: "open", ...extra }
  } as ReturnType<typeof useConnectStatus>);

const renderStep = (props: Partial<Parameters<typeof ConnectCommandStep>[0]> = {}) =>
  render(<ConnectCommandStep address="kiranfin.example.com" name="kiranfin" onCancel={jest.fn()} onNext={jest.fn()} reconnect={false} target={{ address: "kiranfin.example.com", name: "kiranfin" }} {...props} />);

describe("ConnectCommandStep", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate"] }).setSystemTime(NOW);
    jest.clearAllMocks();
    showCommand(command);
    showStatus();
  });

  afterEach(() => jest.useRealTimers());

  it("shows the command for the named server and its validity", () => {
    renderStep();

    expect(screen.getByText("Auf kiranfin ausführen")).toBeTruthy();
    expect(screen.getByText(command.command)).toBeTruthy();
    expect(screen.getByText("Gültig bis 13:30, nur für kiranfin")).toBeTruthy();
    expect(screen.getByText("Wartet auf den Befehl")).toBeTruthy();
  });

  it("copies the command and says so", async () => {
    renderStep();

    await act(async () => {
      fireEvent.press(screen.getByText("Kopieren"));
    });

    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(command.command);
    expect(screen.getByText("Kopiert")).toBeTruthy();
  });

  it("shares the command", () => {
    const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
    renderStep();

    fireEvent.press(screen.getByText("Teilen"));

    expect(share).toHaveBeenCalledWith({ message: command.command });
  });

  it("follows the stages of the live events", () => {
    showStatus({ stage: "enrolled" });
    renderStep();

    expect(screen.getByText("Befehl gestartet")).toBeTruthy();
    expect(screen.getByText("Agent installiert")).toBeTruthy();
    expect(screen.getByText("Wartet auf erste Werte")).toBeTruthy();
    expect(screen.queryByText("Backends wählen")).toBeNull();
  });

  it("offers the backends once the first values arrived", () => {
    const onNext = jest.fn();
    showStatus({ servers: [{ id: "s1", name: "kiranfin" }], stage: "reporting" });
    renderStep({ onNext });

    fireEvent.press(screen.getByText("Backends wählen"));

    expect(onNext).toHaveBeenCalledWith({ id: "s1", name: "kiranfin" });
  });

  it("ends with Fertig when reconnecting", () => {
    showStatus({ servers: [{ id: "s1", name: "kiranfin" }], stage: "reporting" });
    renderStep({ reconnect: true });

    expect(screen.getByText("Fertig")).toBeTruthy();
    expect(screen.queryByText("Backends wählen")).toBeNull();
  });

  it("shows why the install failed and asks for a new command", () => {
    showStatus({ failReason: "Das Skript braucht root.", stage: "failed" });
    renderStep();

    expect(screen.getByText("Installation abgebrochen")).toBeTruthy();
    expect(screen.getByText("Das Skript braucht root.")).toBeTruthy();
    // The header line of the command has the same label, the one in the red box is the last.
    fireEvent.press(screen.getAllByText("Neuer Befehl")[1]);
    expect(refresh).toHaveBeenCalled();
  });

  it("warns when the server reported from another address", () => {
    showStatus({ addressMatch: { from: "198.51.100.4", matches: false }, servers: [{ id: "s1", name: "kiranfin" }], stage: "reporting" });
    renderStep();

    expect(screen.getByText(/Hat sich von 198.51.100.4 gemeldet, nicht von kiranfin.example.com/)).toBeTruthy();
  });

  it("offers a new command when the old one ran out", () => {
    jest.setSystemTime(new Date(NOW.getTime() + 31 * 60 * 1000));
    renderStep();
    act(() => {
      jest.advanceTimersByTime(15 * 1000);
    });

    expect(screen.getByText("Der Befehl ist abgelaufen")).toBeTruthy();
    fireEvent.press(screen.getByText("Neuen Befehl holen"));
    expect(refresh).toHaveBeenCalled();
  });

  it.each(["open", "started", "failed"] as const)("lets the user cancel the connection while it is %s", (stage) => {
    const onCancel = jest.fn();
    showStatus({ stage });
    renderStep({ onCancel });

    fireEvent.press(screen.getByText("Abbrechen"));

    expect(onCancel).toHaveBeenCalledWith("c1");
  });

  it("has no cancel once the server exists", () => {
    showStatus({ servers: [{ id: "s1", name: "kiranfin" }], stage: "enrolled" });
    renderStep();

    expect(screen.queryByText("Abbrechen")).toBeNull();
  });
});
