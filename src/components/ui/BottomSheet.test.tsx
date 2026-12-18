import { act, fireEvent, screen } from "@testing-library/react-native";
import { Modal, Text } from "react-native";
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

  it("closes through the back button request of the modal", () => {
    const onClose = jest.fn();
    render(
      <BottomSheet onClose={onClose}>
        <Text>Inhalt</Text>
      </BottomSheet>
    );

    act(() => {
      screen.UNSAFE_getByType(Modal).props.onRequestClose();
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
