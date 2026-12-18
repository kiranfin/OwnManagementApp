import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { makeCheck, makeService } from "../../test/serverFixtures";
import { MonitoredService, ServerView } from "../../types";
import { BackendDetailSheet } from "./BackendDetailSheet";

const service = (overrides: Partial<MonitoredService> = {}): MonitoredService =>
  makeService({
    avgLatency24h: 52,
    id: "b1",
    lastCheck: makeCheck(),
    lastOkAt: new Date().toISOString(),
    name: "CoC Tracker",
    serverId: "s1",
    target: "http://127.0.0.1:3002/healthz",
    uptime24h: 100,
    uptime7d: 99.6,
    ...overrides
  });

const NOW = Date.now();

const serverView = { color: "blue", name: "oracle", short: "OR" } as ServerView;

const renderSheet = (value: MonitoredService, props: Partial<Parameters<typeof BackendDetailSheet>[0]> = {}) =>
  render(
    <BackendDetailSheet
      checking={false}
      onCheck={jest.fn()}
      onClose={jest.fn()}
      onEdit={jest.fn()}
      onReinstallAgent={jest.fn()}
      onRemove={jest.fn()}
      onToggleEnabled={jest.fn()}
      saving={false}
      server={null}
      service={value}
      visible
      {...props}
    />
  );

describe("BackendDetailSheet", () => {
  it("shows the status and the result of the last check, with one button", () => {
    renderSheet(service());

    expect(screen.getByText("Online")).toBeTruthy();
    expect(screen.getByText("Gerade geprüft: 200 OK in 41 ms")).toBeTruthy();
    expect(screen.getAllByRole("button").map((button) => button.props.accessibilityLabel).filter(Boolean)).toEqual(
      expect.arrayContaining(["Backend bearbeiten", "Backend entfernen"])
    );
    expect(screen.queryByText("Pausieren")).toBeNull();
    expect(screen.queryByText("Bearbeiten")).toBeNull();
    expect(screen.queryByText("Quelle")).toBeNull();
  });

  it("checks right now", () => {
    const onCheck = jest.fn();
    renderSheet(service(), { onCheck });

    fireEvent.press(screen.getByText("Jetzt prüfen"));

    expect(onCheck).toHaveBeenCalled();
  });

  it("pauses and resumes with the switch", () => {
    const onToggleEnabled = jest.fn();
    renderSheet(service(), { onToggleEnabled });

    fireEvent(screen.getByLabelText("Regelmäßig prüfen"), "selectedChange", false);

    expect(onToggleEnabled).toHaveBeenCalledWith(false);
  });

  it("keeps the switch usable while another save is running", () => {
    const onToggleEnabled = jest.fn();
    renderSheet(service(), { onToggleEnabled, saving: true });

    fireEvent(screen.getByLabelText("Regelmäßig prüfen"), "selectedChange", false);

    expect(onToggleEnabled).toHaveBeenCalledWith(false);
  });

  it("names the start of an outage", () => {
    const since = new Date(2026, 11, 18, 14, 2).toISOString();
    renderSheet(service({ failingSince: since, reason: "process_missing", status: "offline" }));

    expect(screen.getByText("Offline seit 14:02")).toBeTruthy();
    expect(screen.getByText(/hört kein Prozess mehr/)).toBeTruthy();
  });

  it("edits and removes through the two icons", () => {
    const onEdit = jest.fn();
    const onRemove = jest.fn();
    renderSheet(service(), { onEdit, onRemove });

    fireEvent.press(screen.getByLabelText("Backend bearbeiten"));
    fireEvent.press(screen.getByLabelText("Backend entfernen"));

    expect(onEdit).toHaveBeenCalled();
    expect(onRemove).toHaveBeenCalled();
  });

  it("shows players, version and the player bars of a Minecraft server", () => {
    const hours = Array.from({ length: 24 }, (_, index) => (index % 5 === 0 ? 4 : 1));
    renderSheet(
      service({
        kind: "minecraft",
        lastCheck: makeCheck({ latencyMs: 12 }, { players: { max: 20, online: 2, sample: ["Kiranfin", "Lukas"] }, version: "Paper 1.8.8" }),
        players24h: hours,
        target: "localhost:25565"
      }),
      { server: serverView }
    );

    expect(screen.getByText("Minecraft auf oracle")).toBeTruthy();
    expect(screen.getByText("2 / 20")).toBeTruthy();
    expect(screen.getByText("Spieler in den letzten 24 Stunden")).toBeTruthy();
    expect(screen.getByText("max. 4")).toBeTruthy();
    expect(screen.getByText("Paper 1.8.8")).toBeTruthy();
    expect(screen.getByText("Kiranfin und Lukas")).toBeTruthy();
    expect(screen.getByText("Jede Minute, mit Spielerzahl")).toBeTruthy();
  });

  it("shows the warning of a full server in amber with its text", () => {
    renderSheet(
      service({
        kind: "minecraft",
        lastCheck: makeCheck({}, { players: { max: 20, online: 20 }, version: "Paper 1.8.8" }),
        status: "warning",
        target: "localhost:25565",
        warning: "full"
      })
    );

    expect(screen.getByText("Voll")).toBeTruthy();
    expect(screen.getByText("20 von 20 Spielern. Neue Spieler kommen gerade nicht mehr rein.")).toBeTruthy();
  });

  it("shows unit and start of a systemd service", () => {
    const since = new Date(NOW - 3 * 86_400_000).toISOString();
    renderSheet(service({ kind: "systemd", lastCheck: makeCheck({}, { activeSince: since, activeState: "active", memoryBytes: 84 * 1024 * 1024, restarts: 1, subState: "running" }), target: "nginx.service" }));

    expect(screen.getByText("Läuft")).toBeTruthy();
    expect(screen.getByText("nginx.service")).toBeTruthy();
    expect(screen.getByText("systemd")).toBeTruthy();
    expect(screen.getByText("Gerade geprüft: active (running)")).toBeTruthy();
  });

  it("shows address and check of a port", () => {
    renderSheet(service({ kind: "tcp", target: "localhost:5432", timeoutMs: 3000 }));

    expect(screen.getByText("Nimmt der Port Verbindungen an")).toBeTruthy();
    expect(screen.getByText("Jede Minute, Timeout 3 s")).toBeTruthy();
  });

  it("offers to reinstall an agent that is too old", () => {
    const onReinstallAgent = jest.fn();
    renderSheet(service({ kind: "minecraft", lastCheck: null, reason: "agent_outdated", status: "unknown", target: "localhost:25565" }), { onReinstallAgent });

    fireEvent.press(screen.getByText("Agent neu installieren"));

    expect(onReinstallAgent).toHaveBeenCalled();
  });

  it("shows no reinstall hint for an agent that is fine", () => {
    renderSheet(service());

    expect(screen.queryByText("Agent neu installieren")).toBeNull();
  });
});
