import { act, fireEvent, screen } from "@testing-library/react-native";
import { BackHandler, StyleSheet, Text } from "react-native";
import { renderWithProviders as render } from "../../test/render";
import { BottomSheet } from "./BottomSheet";

jest.mock("../../hooks/useReducedMotion", () => ({ useReducedMotion: () => false }));

describe("BottomSheet", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the title and the content", () => {
    render(
      <BottomSheet onClose={jest.fn()} title="Eintrag">
        <Text>Inhalt</Text>
      </BottomSheet>
    );

    expect(screen.getByText("Eintrag")).toBeOnTheScreen();
    expect(screen.getByText("Inhalt")).toBeOnTheScreen();
  });

  // Regression: a percentage maxHeight on the panel was resolved against its wrapper without a height and left an empty band
  // above the tab bar under every tall sheet.
  it("limits the height on the sliding wrapper, not on the panel", () => {
    render(
      <BottomSheet onClose={jest.fn()} title="Eintrag">
        <Text>Inhalt</Text>
      </BottomSheet>
    );

    const panel = screen.UNSAFE_getAllByProps({ accessibilityViewIsModal: true }).filter((node) => typeof node.type === "string")[0];
    expect(StyleSheet.flatten(panel.props.style).maxHeight).toBeUndefined();
    expect(StyleSheet.flatten(panel.props.style).flexShrink).toBe(1);
    let wrapper = panel.parent;
    while (wrapper && typeof wrapper.type !== "string") wrapper = wrapper.parent;
    expect(StyleSheet.flatten(wrapper?.props.style).maxHeight).toBe("88%");
  });

  // Regression: the slide is an animated transform that only the native view knows. Until the resting position is also a plain
  // style prop, React Native measures the sheet below the screen and every button inside drops a press once the finger moves.
  it("passes the resting position as a plain style once the sheet slid in", () => {
    render(
      <BottomSheet onClose={jest.fn()} title="Eintrag">
        <Text>Inhalt</Text>
      </BottomSheet>
    );
    const hasRestingStyle = () => {
      const panel = screen.UNSAFE_getAllByProps({ accessibilityViewIsModal: true }).filter((node) => typeof node.type === "string")[0];
      let wrapper = panel.parent;
      while (wrapper && typeof wrapper.type !== "string") wrapper = wrapper.parent;
      return (wrapper?.props.style as unknown[]).flat(Infinity).some((entry) => JSON.stringify(entry) === JSON.stringify({ transform: [{ translateY: 0 }] }));
    };

    expect(hasRestingStyle()).toBe(false);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(hasRestingStyle()).toBe(true);
  });

  it("calls onClose only after the exit animation when the close button is pressed", () => {
    const onClose = jest.fn();
    render(
      <BottomSheet onClose={onClose} title="Eintrag">
        <Text>Inhalt</Text>
      </BottomSheet>
    );

    fireEvent.press(screen.getAllByRole("button", { name: "Schließen" })[0]);
    expect(onClose).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes through the hardware back button", () => {
    const onClose = jest.fn();
    const addListener = jest.spyOn(BackHandler, "addEventListener");
    render(
      <BottomSheet onClose={onClose}>
        <Text>Inhalt</Text>
      </BottomSheet>
    );

    act(() => {
      const [, pressBack] = addListener.mock.calls[0];
      expect(pressBack()).toBe(true);
      jest.advanceTimersByTime(1000);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("slides out without calling onClose when the parent hides it", () => {
    const onClose = jest.fn();
    const onClosed = jest.fn();
    const { rerender } = render(
      <BottomSheet onClose={onClose} onClosed={onClosed} visible>
        <Text>Inhalt</Text>
      </BottomSheet>
    );

    rerender(
      <BottomSheet onClose={onClose} onClosed={onClosed} visible={false}>
        <Text>Inhalt</Text>
      </BottomSheet>
    );
    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(onClose).not.toHaveBeenCalled();
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Inhalt")).toBeNull();
  });
});
