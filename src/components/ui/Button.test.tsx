import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { Button } from "./Button";

describe("Button", () => {
  it("shows its label and calls onPress", () => {
    const onPress = jest.fn();
    render(<Button onPress={onPress}>Speichern</Button>);

    fireEvent.press(screen.getByText("Speichern"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("swaps the label for a spinner and ignores presses while loading", () => {
    const onPress = jest.fn();
    render(<Button loading onPress={onPress}>Speichern</Button>);

    expect(screen.queryByText("Speichern")).toBeNull();
    const button = screen.getByRole("button");
    expect(button).toBeBusy();

    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("ignores presses while disabled", () => {
    const onPress = jest.fn();
    render(<Button disabled onPress={onPress}>Löschen</Button>);

    fireEvent.press(screen.getByText("Löschen"));
    expect(onPress).not.toHaveBeenCalled();
  });
});
