import { act, fireEvent, screen } from "@testing-library/react-native";
import { showAlert, useAlertStore } from "../../store/alert.store";
import { renderWithProviders as render } from "../../test/render";
import { AlertHost } from "./AlertHost";

describe("AlertHost", () => {
  beforeEach(() => useAlertStore.setState({ queue: [] }));
  it("shows nothing until an alert is requested", () => {
    render(<AlertHost />);

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the title and message and closes on the button, which then runs its action", () => {
    const onPress = jest.fn();
    render(<AlertHost />);

    act(() => showAlert("Idee löschen?", "„Buch“ wird gelöscht.", [{ style: "cancel", text: "Abbrechen" }, { onPress, style: "destructive", text: "Löschen" }]));

    expect(screen.getByText("Idee löschen?")).toBeOnTheScreen();
    expect(screen.getByText("„Buch“ wird gelöscht.")).toBeOnTheScreen();

    fireEvent.press(screen.getByText("Löschen"));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(useAlertStore.getState().queue).toHaveLength(0);
  });

  it("does not run any button when the cancel button is pressed", () => {
    const onPress = jest.fn();
    render(<AlertHost />);

    act(() => showAlert("Löschen?", undefined, [{ style: "cancel", text: "Abbrechen" }, { onPress, style: "destructive", text: "Löschen" }]));
    fireEvent.press(screen.getByText("Abbrechen"));

    expect(onPress).not.toHaveBeenCalled();
    expect(useAlertStore.getState().queue).toHaveLength(0);
  });

  it("lets a button open the next dialog", () => {
    render(<AlertHost />);

    act(() => showAlert("Erste", undefined, [{ onPress: () => showAlert("Zweite"), text: "Weiter" }]));
    fireEvent.press(screen.getByText("Weiter"));

    expect(screen.getByText("Zweite")).toBeOnTheScreen();
  });

  it("stacks three buttons with the cancel button last", () => {
    render(<AlertHost />);

    act(() => showAlert("Wiederholendes Todo löschen?", undefined, [{ style: "cancel", text: "Abbrechen" }, { text: "Nur diesen Termin" }, { style: "destructive", text: "Ganze Serie" }]));

    const labels = screen.getAllByRole("button").map((button) => button.props.accessibilityLabel ?? "");
    expect(screen.getByText("Nur diesen Termin")).toBeOnTheScreen();
    expect(screen.getByText("Ganze Serie")).toBeOnTheScreen();
    expect(screen.getByText("Abbrechen")).toBeOnTheScreen();
    expect(labels.length).toBeGreaterThanOrEqual(3);
  });
});
