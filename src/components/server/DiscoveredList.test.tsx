import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { makeFind } from "../../test/serverFixtures";
import { DiscoveredList } from "./DiscoveredList";

const find = makeFind({ key: "s1:port:3000" });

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

  it("ignores a second tap while a find is being added", () => {
    const onAdopt = jest.fn();
    const onDismiss = jest.fn();
    render(<DiscoveredList busyKeys={new Set([find.key])} items={[find]} onAdopt={onAdopt} onDismiss={onDismiss} />);

    // The adding button shows a spinner instead of its label while it works.
    screen.getAllByRole("button").forEach((button) => fireEvent.press(button));

    expect(onAdopt).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("describes Minecraft, port and container finds in their own words", () => {
    const minecraft = makeFind({ details: { players: { max: 20, online: 2 }, version: "Paper 1.8.8" }, key: "m", kind: "minecraft", name: "Survival", port: 25565 });
    const container = makeFind({ key: "c", kind: "docker", name: "web", port: null });
    render(<DiscoveredList items={[minecraft, container]} onAdopt={jest.fn()} onDismiss={jest.fn()} />);

    expect(screen.getByText("Port 25565, Minecraft Paper 1.8.8, 2 von 20 Spielern")).toBeTruthy();
    expect(screen.getByText("Container, ohne Port")).toBeTruthy();
  });
});
