import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { CheckKindTiles } from "./CheckKindTiles";

describe("CheckKindTiles", () => {
  it("shows four types with a hint and marks the chosen one", () => {
    render(<CheckKindTiles kind="minecraft" onChange={jest.fn()} />);

    expect(screen.getByText("Spieler und Version")).toBeTruthy();
    expect(screen.getByLabelText("Typ Minecraft").props.accessibilityState.selected).toBe(true);
    expect(screen.getByLabelText("Typ Port").props.accessibilityState.selected).toBe(false);
  });

  it("marks Dienst for systemd and for Docker", () => {
    const { rerender } = render(<CheckKindTiles kind="systemd" onChange={jest.fn()} />);
    expect(screen.getByLabelText("Typ Dienst").props.accessibilityState.selected).toBe(true);

    rerender(<CheckKindTiles kind="docker" onChange={jest.fn()} />);
    expect(screen.getByLabelText("Typ Dienst").props.accessibilityState.selected).toBe(true);
  });

  it("reports the picked type and keeps Docker when Dienst is tapped again", () => {
    const onChange = jest.fn();
    const { rerender } = render(<CheckKindTiles kind="http" onChange={onChange} />);

    fireEvent.press(screen.getByLabelText("Typ Port"));
    expect(onChange).toHaveBeenLastCalledWith("tcp");

    fireEvent.press(screen.getByLabelText("Typ Dienst"));
    expect(onChange).toHaveBeenLastCalledWith("systemd");

    rerender(<CheckKindTiles kind="docker" onChange={onChange} />);
    fireEvent.press(screen.getByLabelText("Typ Dienst"));
    expect(onChange).toHaveBeenLastCalledWith("docker");
  });
});
