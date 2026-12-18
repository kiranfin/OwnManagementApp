import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { makeCheck, makeService } from "../../test/serverFixtures";
import { BackendRow } from "./BackendRow";

describe("BackendRow", () => {
  it("names the backend with its status and opens it", () => {
    const onOpen = jest.fn();
    const service = makeService({ lastCheck: makeCheck(), name: "API" });
    render(<BackendRow first onOpen={onOpen} service={service} />);

    fireEvent.press(screen.getByLabelText("API, Online"));

    expect(onOpen).toHaveBeenCalledWith(service);
    expect(screen.getByText("Port 3000, 41 ms")).toBeTruthy();
  });

  it("tells a warning in its label and in the meta line", () => {
    const service = makeService({
      kind: "minecraft",
      lastCheck: makeCheck({ latencyMs: 12 }, { players: { max: 20, online: 20 } }),
      name: "Survival",
      status: "warning",
      target: "localhost:25565",
      warning: "full"
    });
    render(<BackendRow first onOpen={jest.fn()} service={service} />);

    expect(screen.getByLabelText("Survival, Voll")).toBeTruthy();
    expect(screen.getByText("Port 25565, 20 von 20 Spielern, 12 ms")).toBeTruthy();
  });

  it("tells that a gone container is the problem", () => {
    const service = makeService({ kind: "docker", name: "Web", reason: "container_missing", status: "offline", target: "web" });
    render(<BackendRow first onOpen={jest.fn()} service={service} />);

    expect(screen.getByText("Docker, Container fehlt")).toBeTruthy();
  });
});
