import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { StateView } from "./StateView";

describe("StateView", () => {
  it("shows title, message and one action in the empty state", () => {
    const onAction = jest.fn();
    render(<StateView actionLabel="Notiz anlegen" message="Noch nichts notiert." onAction={onAction} title="Keine Notizen" />);

    expect(screen.getByText("Keine Notizen")).toBeOnTheScreen();
    expect(screen.getByText("Noch nichts notiert.")).toBeOnTheScreen();

    fireEvent.press(screen.getByText("Notiz anlegen"));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("offers a retry in the error state", () => {
    const onAction = jest.fn();
    render(<StateView actionLabel="Erneut versuchen" message="Server nicht erreichbar" onAction={onAction} title="Fehler" type="error" />);

    fireEvent.press(screen.getByText("Erneut versuchen"));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("hides the button when the action handler is missing", () => {
    render(<StateView actionLabel="Erneut versuchen" title="Fehler" type="error" />);

    expect(screen.queryByText("Erneut versuchen")).toBeNull();
  });
});
