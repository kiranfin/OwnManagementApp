import { act, fireEvent, screen } from "@testing-library/react-native";
import { useDiscoveredServices } from "../../hooks/useServer";
import { renderWithProviders as render } from "../../test/render";
import { makeFind } from "../../test/serverFixtures";
import { DiscoveredService } from "../../types";
import { ConnectBackendsStep } from "./ConnectBackendsStep";

jest.mock("../../hooks/useServer");

const item = (port: number, name: string, healthPath: string | null = "/health"): DiscoveredService =>
  makeFind({
    command: "node",
    healthPath,
    key: `s1:port:${port}`,
    name,
    nameSource: "package",
    port,
    statusCode: healthPath ? 200 : null,
    suggestedTarget: `http://203.0.113.7:${port}${healthPath ?? ""}`
  });

const showFound = (data: DiscoveredService[]) =>
  jest.mocked(useDiscoveredServices).mockReturnValue({ data, refetch: jest.fn() } as unknown as ReturnType<typeof useDiscoveredServices>);

const renderStep = (props: Partial<Parameters<typeof ConnectBackendsStep>[0]> = {}) =>
  render(<ConnectBackendsStep adding={false} onAdd={jest.fn()} onAddCustom={jest.fn()} onSkip={jest.fn()} server={null} serverId="s1" serverName="kiranfin" {...props} />);

describe("ConnectBackendsStep", () => {
  it("lists the found backends ticked and adds them all", () => {
    const onAdd = jest.fn();
    showFound([item(4100, "api"), item(3000, "web")]);
    renderStep({ onAdd });

    expect(screen.getByText("kiranfin ist verbunden")).toBeTruthy();
    fireEvent.press(screen.getByText("2 Backends hinzufügen"));

    expect(onAdd).toHaveBeenCalledWith([
      { kind: "http", name: "api", target: "http://203.0.113.7:4100/health" },
      { kind: "http", name: "web", target: "http://203.0.113.7:3000/health" }
    ]);
  });

  it("leaves out a backend the user unticks", () => {
    const onAdd = jest.fn();
    showFound([item(4100, "api"), item(3000, "web")]);
    renderStep({ onAdd });

    fireEvent.press(screen.getByLabelText("web"));
    fireEvent.press(screen.getByText("1 Backend hinzufügen"));

    expect(onAdd).toHaveBeenCalledWith([{ kind: "http", name: "api", target: "http://203.0.113.7:4100/health" }]);
  });

  it("closes instead of adding when everything is unticked", () => {
    const onAdd = jest.fn();
    const onSkip = jest.fn();
    showFound([item(4100, "api")]);
    renderStep({ onAdd, onSkip });

    fireEvent.press(screen.getByLabelText("api"));
    fireEvent.press(screen.getByText("Fertig"));

    expect(onAdd).not.toHaveBeenCalled();
    expect(onSkip).toHaveBeenCalled();
  });

  it("offers Minecraft servers and open ports with what the agent saw", () => {
    const onAdd = jest.fn();
    showFound([
      makeFind({ details: { players: { max: 20, online: 2 }, version: "Paper 1.8.8" }, key: "s1:port:25565", kind: "minecraft", name: "Survival", port: 25565, suggestedTarget: "127.0.0.1:25565" }),
      makeFind({ key: "s1:port:5432", kind: "tcp", name: "postgres", port: 5432, suggestedTarget: "127.0.0.1:5432" })
    ]);
    renderStep({ onAdd });

    expect(screen.getByText("Port 25565, Minecraft Paper 1.8.8, 2 von 20 Spielern")).toBeTruthy();
    fireEvent.press(screen.getByText("2 Backends hinzufügen"));

    expect(onAdd).toHaveBeenCalledWith([
      { kind: "minecraft", name: "Survival", target: "127.0.0.1:25565" },
      { kind: "tcp", name: "postgres", target: "127.0.0.1:5432" }
    ]);
  });

  it("leaves containers for the form and says so", () => {
    showFound([item(4100, "api"), makeFind({ key: "s1:docker:web", kind: "docker", name: "web", port: null, suggestedTarget: "web" })]);
    renderStep();

    expect(screen.queryByText("web")).toBeNull();
    expect(screen.getByText("1 weiterer Dienst steht unter Backend hinzufügen")).toBeTruthy();
  });

  it("searches first, then asks for the URL when nothing was found", () => {
    jest.useFakeTimers();
    const onAddCustom = jest.fn();
    showFound([]);
    renderStep({ onAddCustom });

    expect(screen.getByText("Der Agent sucht nach Backends")).toBeTruthy();
    act(() => {
      jest.advanceTimersByTime(31 * 1000);
    });
    jest.useRealTimers();

    expect(screen.getByText(/kein Backend mit HTTP gefunden/)).toBeTruthy();
    fireEvent.press(screen.getByText("URL eintragen"));
    expect(onAddCustom).toHaveBeenCalled();
  });
});
