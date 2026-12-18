import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { PressableScale } from "./PressableScale";

describe("PressableScale", () => {
  it("passes the press on and keeps the accessibility role", () => {
    const onPress = jest.fn();
    render(
      <PressableScale accessibilityLabel="Kantine öffnen" accessibilityRole="button" onPress={onPress}>
        <Text>Kantine</Text>
      </PressableScale>
    );

    fireEvent.press(screen.getByRole("button", { name: "Kantine öffnen" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("calls the press in and out handlers of the caller", () => {
    const onPressIn = jest.fn();
    const onPressOut = jest.fn();
    render(
      <PressableScale accessibilityLabel="Kachel" accessibilityRole="button" onPressIn={onPressIn} onPressOut={onPressOut}>
        <Text>Kachel</Text>
      </PressableScale>
    );

    fireEvent(screen.getByRole("button", { name: "Kachel" }), "pressIn");
    fireEvent(screen.getByRole("button", { name: "Kachel" }), "pressOut");

    expect(onPressIn).toHaveBeenCalledTimes(1);
    expect(onPressOut).toHaveBeenCalledTimes(1);
  });
});
