import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { TodayWidget } from "./TodayWidget";

describe("TodayWidget", () => {
  it("opens the module on a tap and the new form on a long press", () => {
    const onPress = jest.fn();
    const onCreate = jest.fn();
    render(
      <TodayWidget accessibilityLabel="Watchlist" createLabel="Eintrag anlegen" onCreate={onCreate} onPress={onPress} tone="plum">
        <Text>Severance</Text>
      </TodayWidget>
    );

    fireEvent.press(screen.getByRole("button", { name: "Watchlist" }));
    fireEvent(screen.getByRole("button", { name: "Watchlist" }), "longPress");

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it("offers the long press to screen readers as an action", () => {
    render(
      <TodayWidget accessibilityLabel="Watchlist" createLabel="Eintrag anlegen" onCreate={jest.fn()} onPress={jest.fn()} tone="plum">
        <Text>Severance</Text>
      </TodayWidget>
    );

    expect(screen.getByRole("button", { name: "Watchlist" }).props.accessibilityActions).toEqual([{ label: "Eintrag anlegen", name: "create" }]);
  });
});
