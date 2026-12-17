import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { DiscoveredService, HealthCheckResult, ServerView } from "../../types";
import { BackendFormSheet } from "./BackendFormSheet";

const server = (id: string, name: string): ServerView => ({
  address: null,
  agent: { lastSeenAt: null, outdated: false, state: "online", version: "1.3.0" },
  color: "blue",
  counts: { offline: 0, online: 0, slow: 0, total: 0 },
  id,
  info: null,
  live: null,
  location: null,
  name,
  provider: null,
  short: name.slice(0, 2).toUpperCase(),
  traffic: { inBytes: 0, month: null, outBytes: 0 }
});

const grafana: DiscoveredService = {
  command: "grafana-server",
  directory: null,
  healthPath: "/api/health",
  key: "s2:port:3000",
  name: "Grafana",
  nameSource: "health",
  port: 3000,
  statusCode: 200,
  suggestedUrl: "http://127.0.0.1:3000/api/health",
  via: "process"
};

const ok: HealthCheckResult = { bodyPreview: null, error: null, latencyMs: 38, ok: true, processRunning: true, reason: null, slow: false, statusCode: 200 };

const renderForm = (props: Partial<Parameters<typeof BackendFormSheet>[0]> = {}) =>
  render(
    <BackendFormSheet
      defaultServerId="s2"
      discovered={[grafana]}
      onClose={jest.fn()}
      onSave={jest.fn()}
      onServerChange={jest.fn()}
      onTest={jest.fn()}
      prefill={null}
      saving={false}
      servers={[server("s1", "kiranfin"), server("s2", "kiranfin-2")]}
      service={null}
      testError={null}
      testResult={null}
      testing={false}
      visible
      {...props}
    />
  );

describe("BackendFormSheet", () => {
  it("fills name and URL from a found service and tests the URL by itself", () => {
    const onTest = jest.fn();
    renderForm({ onTest });

    fireEvent.press(screen.getByText("Grafana, Port 3000"));

    expect(screen.getByLabelText("Name").props.value).toBe("Grafana");
    expect(screen.getByLabelText("Health-URL").props.value).toBe("http://127.0.0.1:3000/api/health");
    expect(onTest).toHaveBeenCalledWith({ expect: "2xx", healthUrl: "http://127.0.0.1:3000/api/health", serverId: "s2", timeoutMs: 5000 });
  });

  it("tests when the URL field is left, but only once per URL and only a valid one", () => {
    const onTest = jest.fn();
    renderForm({ discovered: [], onTest });

    fireEvent.changeText(screen.getByLabelText("Health-URL"), "nonsense");
    fireEvent(screen.getByLabelText("Health-URL"), "blur");
    expect(onTest).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByLabelText("Health-URL"), "http://127.0.0.1:3001/health");
    fireEvent(screen.getByLabelText("Health-URL"), "blur");
    fireEvent(screen.getByLabelText("Health-URL"), "blur");
    expect(onTest).toHaveBeenCalledTimes(1);
  });

  it("shows the result under the field and has no Testen button", () => {
    renderForm({ discovered: [], testResult: ok });

    fireEvent.changeText(screen.getByLabelText("Health-URL"), "http://127.0.0.1:3001/health");
    fireEvent(screen.getByLabelText("Health-URL"), "blur");

    expect(screen.getByText("Antwortet: 200 OK in 38 ms")).toBeTruthy();
    expect(screen.queryByText("Testen")).toBeNull();
  });

  it("folds the rarely used settings and saves with one button", () => {
    const onSave = jest.fn();
    renderForm({ discovered: [], onSave });

    expect(screen.queryByText("Gilt als online bei")).toBeNull();
    fireEvent.press(screen.getByText("Erweitert"));
    expect(screen.getByText("Gilt als online bei")).toBeTruthy();

    fireEvent.changeText(screen.getByLabelText("Name"), "API");
    fireEvent.changeText(screen.getByLabelText("Health-URL"), "http://127.0.0.1:3001/health");
    fireEvent.press(screen.getByText("Hinzufügen"));

    expect(onSave).toHaveBeenCalledWith({ expect: "2xx", healthUrl: "http://127.0.0.1:3001/health", name: "API", serverId: "s2", source: "manual", timeoutMs: 5000 });
  });

  it("hides the server chips when the server is fixed", () => {
    renderForm({ serverLocked: true });

    expect(screen.queryByText("Läuft auf")).toBeNull();
  });
});
