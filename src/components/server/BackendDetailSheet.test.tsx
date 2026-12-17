import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { MonitoredService } from "../../types";
import { BackendDetailSheet } from "./BackendDetailSheet";

const NOW = Date.now();

const service = (overrides: Partial<MonitoredService> = {}): MonitoredService => ({
  avgLatency24h: 52,
  enabled: true,
  expect: "2xx",
  failingSince: null,
  healthUrl: "http://127.0.0.1:3002/healthz",
  id: "b1",
  lastCheck: { checkedAt: new Date(NOW - 5000).toISOString(), error: null, latencyMs: 41, ok: true, processRunning: true, statusCode: 200 },
  lastOkAt: new Date(NOW - 5000).toISOString(),
  name: "CoC Tracker",
  reason: null,
  recent: [],
  serverId: "s1",
  source: "manual",
  status: "online",
  timeoutMs: 5000,
  uptime24h: 100,
  uptime7d: 99.6,
  ...overrides
});

const renderSheet = (value: MonitoredService, props: Partial<Parameters<typeof BackendDetailSheet>[0]> = {}) =>
  render(
    <BackendDetailSheet
      checking={false}
      onCheck={jest.fn()}
      onClose={jest.fn()}
      onEdit={jest.fn()}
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
});
