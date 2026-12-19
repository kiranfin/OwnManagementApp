import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { makeFind, makeService, makeTestResult } from "../../test/serverFixtures";
import { ServerView } from "../../types";
import { BackendFormSheet } from "./BackendFormSheet";

const server = (id: string, name: string): ServerView => ({
  address: null,
  agent: { lastSeenAt: null, outdated: false, sharedWithOtherAccounts: false, state: "online", version: "1.3.0" },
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

const grafana = makeFind({ key: "s2:port:3000" });
const minecraftFind = makeFind({ key: "s2:port:25565", kind: "minecraft", name: "Survival", port: 25565, suggestedTarget: "127.0.0.1:25565" });
const ok = makeTestResult();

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
    expect(screen.getByLabelText("Adresse").props.value).toBe("http://127.0.0.1:3000/api/health");
    expect(onTest).toHaveBeenCalledWith({ expect: "2xx", kind: "http", options: { certWarnDays: 14, followRedirects: false }, serverId: "s2", target: "http://127.0.0.1:3000/api/health", timeoutMs: 5000 });
  });

  it("tests when the URL field is left, but only once per URL and only a valid one", () => {
    const onTest = jest.fn();
    renderForm({ discovered: [], onTest });

    fireEvent.changeText(screen.getByLabelText("Adresse"), "nonsense");
    fireEvent(screen.getByLabelText("Adresse"), "blur");
    expect(onTest).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByLabelText("Adresse"), "http://127.0.0.1:3001/health");
    fireEvent(screen.getByLabelText("Adresse"), "blur");
    fireEvent(screen.getByLabelText("Adresse"), "blur");
    expect(onTest).toHaveBeenCalledTimes(1);
  });

  it("shows the result under the field and has no Testen button", () => {
    renderForm({ discovered: [], testResult: ok });

    fireEvent.changeText(screen.getByLabelText("Adresse"), "http://127.0.0.1:3001/health");
    fireEvent(screen.getByLabelText("Adresse"), "blur");

    expect(screen.getByText("Antwortet: 200 OK in 38 ms")).toBeTruthy();
    expect(screen.queryByText("Testen")).toBeNull();
  });

  it("folds the rarely used settings and saves a website with one button", () => {
    const onSave = jest.fn();
    renderForm({ discovered: [], onSave });

    expect(screen.queryByText("Gilt als online bei")).toBeNull();
    fireEvent.press(screen.getByText("Erweitert"));
    expect(screen.getByText("Gilt als online bei")).toBeTruthy();
    expect(screen.getByText("Zertifikat warnen")).toBeTruthy();
    expect(screen.getByText("Weiterleitungen folgen")).toBeTruthy();

    fireEvent.changeText(screen.getByLabelText("Name"), "API");
    fireEvent.changeText(screen.getByLabelText("Adresse"), "http://127.0.0.1:3001/health");
    fireEvent.press(screen.getByText("Hinzufügen"));

    expect(onSave).toHaveBeenCalledWith({
      expect: "2xx",
      kind: "http",
      name: "API",
      options: { certWarnDays: 14, followRedirects: false },
      serverId: "s2",
      source: "manual",
      target: "http://127.0.0.1:3001/health",
      timeoutMs: 5000
    });
  });

  it("hides the server chips when the server is fixed", () => {
    renderForm({ serverLocked: true });

    expect(screen.queryByText("Läuft auf")).toBeNull();
  });

  it("offers the four types and only the finds of the chosen one", () => {
    renderForm({ discovered: [grafana, minecraftFind] });

    expect(["Webseite", "Minecraft", "Port", "Dienst"].every((label) => screen.getByLabelText(`Typ ${label}`))).toBe(true);
    expect(screen.getByText("Grafana, Port 3000")).toBeTruthy();
    expect(screen.queryByText("Survival, Port 25565")).toBeNull();

    fireEvent.press(screen.getByLabelText("Typ Minecraft"));

    expect(screen.getByText("Survival, Port 25565")).toBeTruthy();
    expect(screen.queryByText("Grafana, Port 3000")).toBeNull();
  });

  it("takes a Minecraft server with host and port and tests it", () => {
    const onSave = jest.fn();
    const onTest = jest.fn();
    renderForm({ discovered: [], onSave, onTest });

    fireEvent.press(screen.getByLabelText("Typ Minecraft"));
    expect(screen.getByLabelText("Host").props.value).toBe("localhost");
    expect(screen.getByLabelText("Port").props.value).toBe("25565");

    fireEvent.changeText(screen.getByLabelText("Name"), "Survival");
    fireEvent(screen.getByLabelText("Port"), "blur");
    expect(onTest).toHaveBeenCalledWith({ expect: undefined, kind: "minecraft", options: { trackPlayers: true }, serverId: "s2", target: "localhost:25565", timeoutMs: 5000 });

    fireEvent.press(screen.getByText("Hinzufügen"));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ kind: "minecraft", options: { trackPlayers: true }, target: "localhost:25565" }));
  });

  it("keeps the button off until the port is a number in range", () => {
    renderForm({ discovered: [] });

    fireEvent.press(screen.getByLabelText("Typ Port"));
    fireEvent.changeText(screen.getByLabelText("Name"), "Postgres");
    fireEvent.changeText(screen.getByLabelText("Host"), "localhost");
    fireEvent.changeText(screen.getByLabelText("Port"), "99999");
    expect(screen.getByRole("button", { name: "Hinzufügen" }).props.accessibilityState.disabled).toBe(true);

    fireEvent.changeText(screen.getByLabelText("Port"), "5432");
    expect(screen.getByRole("button", { name: "Hinzufügen" }).props.accessibilityState.disabled).toBeFalsy();
  });

  it("switches a service between systemd and Docker and sends no timeout", () => {
    const onSave = jest.fn();
    renderForm({ discovered: [], onSave });

    fireEvent.press(screen.getByLabelText("Typ Dienst"));
    expect(screen.getByLabelText("Unit-Name")).toBeTruthy();

    fireEvent.press(screen.getByText("Docker"));
    fireEvent.changeText(screen.getByLabelText("Containername"), "web");
    fireEvent.changeText(screen.getByLabelText("Name"), "Web");
    fireEvent.press(screen.getByText("Hinzufügen"));

    expect(onSave).toHaveBeenCalledWith({
      expect: undefined,
      kind: "docker",
      name: "Web",
      options: { restartWarnPerHour: 3 },
      serverId: "s2",
      source: "manual",
      target: "web",
      timeoutMs: undefined
    });
  });

  it("opens a Docker find prefilled with the container name", () => {
    renderForm({ discovered: [], prefill: { kind: "docker", name: "web", serverId: "s2", source: "discovered", target: "web" } });

    expect(screen.getByLabelText("Containername").props.value).toBe("web");
    expect(screen.getByLabelText("Name").props.value).toBe("web");
  });

  it("keeps the type fixed while editing", () => {
    const backend = makeService({ kind: "minecraft", name: "Survival", options: { trackPlayers: false }, serverId: "s2", target: "mc.example.com:25565" });
    renderForm({ service: backend });

    expect(screen.queryByLabelText("Typ Webseite")).toBeNull();
    expect(screen.getByLabelText("Host").props.value).toBe("mc.example.com");
    expect(screen.getByLabelText("Port").props.value).toBe("25565");
    expect(screen.getByText("Speichern")).toBeTruthy();
  });
});
