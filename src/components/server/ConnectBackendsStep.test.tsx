import { act, fireEvent, screen } from "@testing-library/react-native";
import { useDiscoveredServices } from "../../hooks/useServer";
import { renderWithProviders as render } from "../../test/render";
import { DiscoveredService } from "../../types";
import { ConnectBackendsStep } from "./ConnectBackendsStep";

jest.mock("../../hooks/useServer");

const item = (port: number, name: string, healthPath: string | null = "/health"): DiscoveredService => ({
  command: "node",
  directory: null,
  healthPath,
  key: `s1:port:${port}`,
  name,
  nameSource: "package",
  port,
  statusCode: healthPath ? 200 : null,
  suggestedUrl: `http://203.0.113.7:${port}${healthPath ?? ""}`,
  via: "process"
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
      { healthUrl: "http://203.0.113.7:4100/health", name: "api" },
      { healthUrl: "http://203.0.113.7:3000/health", name: "web" }
    ]);
  });

  it("leaves out a backend the user unticks", () => {
    const onAdd = jest.fn();
    showFound([item(4100, "api"), item(3000, "web")]);
    renderStep({ onAdd });

    fireEvent.press(screen.getByLabelText("web"));
    fireEvent.press(screen.getByText("1 Backend hinzufügen"));

    expect(onAdd).toHaveBeenCalledWith([{ healthUrl: "http://203.0.113.7:4100/health", name: "api" }]);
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

  it("hides ports that do not answer on HTTP and says so", () => {
    showFound([item(4100, "api"), item(5432, "postgres", null)]);
    renderStep();

    expect(screen.queryByText("postgres")).toBeNull();
    expect(screen.getByText("Port 5432 antwortet nicht auf HTTP und ist ausgeblendet")).toBeTruthy();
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
