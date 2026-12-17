import { act, fireEvent, screen } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { Share } from "react-native";
import { useConnectCommand, useConnectStatus } from "../../hooks/useServerConnect";
import { renderWithProviders as render } from "../../test/render";
import { ConnectCommand } from "../../types";
import { ConnectPanel } from "./ConnectPanel";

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
const showStatus = (servers: { id: string; name: string }[]) =>
  jest.mocked(useConnectStatus).mockReturnValue({ data: { expiresAt: command.expiresAt, servers } } as ReturnType<typeof useConnectStatus>);

describe("ConnectPanel", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate"] }).setSystemTime(NOW);
    jest.clearAllMocks();
    showCommand(command);
    showStatus([]);
  });

  afterEach(() => jest.useRealTimers());

  it("shows the command with its validity and waits for the server", () => {
    render(<ConnectPanel onConnected={jest.fn()} />);

    expect(screen.getByText(command.command)).toBeTruthy();
    expect(screen.getByText("Gültig bis 13:30")).toBeTruthy();
    expect(screen.getByText("Wartet auf deinen Server")).toBeTruthy();
  });

  it("copies the command and says so", async () => {
    render(<ConnectPanel onConnected={jest.fn()} />);

    await act(async () => {
      fireEvent.press(screen.getByText("Kopieren"));
    });

    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(command.command);
    expect(screen.getByText("Kopiert")).toBeTruthy();
  });

  it("shares the command", () => {
    const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
    render(<ConnectPanel onConnected={jest.fn()} />);

    fireEvent.press(screen.getByText("Teilen"));

    expect(share).toHaveBeenCalledWith({ message: command.command });
  });

  it("asks for a new command", () => {
    render(<ConnectPanel onConnected={jest.fn()} />);

    fireEvent.press(screen.getByText("Neuer Befehl"));

    expect(refresh).toHaveBeenCalled();
  });

  it("turns to an expired state once the hour is over", () => {
    render(<ConnectPanel onConnected={jest.fn()} />);

    act(() => {
      jest.advanceTimersByTime(31 * 60 * 1000);
    });

    expect(screen.getByText("Der Befehl ist abgelaufen")).toBeTruthy();
    expect(screen.queryByText(command.command)).toBeNull();
    fireEvent.press(screen.getByText("Neuen Befehl holen"));
    expect(refresh).toHaveBeenCalled();
  });

  it("says which server connected, reports it once and offers the done button", () => {
    const onConnected = jest.fn();
    const onDone = jest.fn();
    showStatus([{ id: "s1", name: "kiranfin" }]);
    const view = render(<ConnectPanel onConnected={onConnected} onDone={onDone} />);
    view.rerender(<ConnectPanel onConnected={onConnected} onDone={onDone} />);

    expect(screen.getByText("kiranfin verbunden")).toBeTruthy();
    expect(onConnected).toHaveBeenCalledTimes(1);
    expect(onConnected).toHaveBeenCalledWith({ id: "s1", name: "kiranfin" });

    fireEvent.press(screen.getByText("Fertig"));
    expect(onDone).toHaveBeenCalled();
  });

  it("names the server a bound command is for", () => {
    render(<ConnectPanel onConnected={jest.fn()} server={{ id: "s1", name: "kiranfin" }} />);

    expect(screen.getByText(/auf kiranfin aus/)).toBeTruthy();
  });

  it("can try again when no command could be made", () => {
    showCommand(null, { failed: true });
    render(<ConnectPanel onConnected={jest.fn()} />);

    fireEvent.press(screen.getByText("Erneut versuchen"));

    expect(refresh).toHaveBeenCalled();
  });
});
