import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { DiscoveredService } from "../../types";
import { DiscoveredList } from "./DiscoveredList";

const find: DiscoveredService = {
  command: "node /home/k/grafana/dist/main.js",
  directory: null,
  healthPath: "/api/health",
  key: "s1:port:3000",
  name: "Grafana",
  nameSource: "health",
  port: 3000,
  statusCode: 200,
  suggestedUrl: "http://127.0.0.1:3000/api/health",
  via: "process"
};

describe("DiscoveredList", () => {
  it("renders nothing without finds", () => {
    render(<DiscoveredList items={[]} onAdopt={jest.fn()} onDismiss={jest.fn()} />);

    expect(screen.queryByText("Neu gefunden")).toBeNull();
  });

  it("shows the name first and a short meta line without the command", () => {
    render(<DiscoveredList items={[find]} onAdopt={jest.fn()} onDismiss={jest.fn()} />);

    expect(screen.getByText("Neu gefunden")).toBeTruthy();
    expect(screen.getByText("Grafana")).toBeTruthy();
    expect(screen.getByText("Port 3000, /api/health antwortet 200")).toBeTruthy();
    expect(screen.queryByText(/main.js/)).toBeNull();
  });

  it("adds and ignores a find", () => {
    const onAdopt = jest.fn();
    const onDismiss = jest.fn();
    render(<DiscoveredList items={[find]} onAdopt={onAdopt} onDismiss={onDismiss} />);

    fireEvent.press(screen.getByText("Hinzufügen"));
    fireEvent.press(screen.getByText("Ignorieren"));

    expect(onAdopt).toHaveBeenCalledWith(find);
    expect(onDismiss).toHaveBeenCalledWith(find);
  });
});
