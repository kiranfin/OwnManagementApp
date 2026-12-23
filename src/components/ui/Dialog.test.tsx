import { act, fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { hideToast, showToast, useToastStore } from "../../store/toast.store";
import { renderWithProviders as render } from "../../test/render";
import { Dialog } from "./Dialog";
import { ToastHost } from "./ToastHost";

jest.mock("../../hooks/useReducedMotion", () => ({ useReducedMotion: () => true }));

describe("Dialog", () => {
  afterEach(() => act(() => hideToast()));

  // Regression: the toast of the root lay behind the window of the dialog, so "Rückgängig" closed the dialog instead.
  it("draws the toast itself while it is open, once and with a working action", () => {
    const onUndo = jest.fn();
    render(
      <>
        <ToastHost />
        <Dialog onClose={jest.fn()} visible>
          <Text>Montag</Text>
        </Dialog>
      </>
    );
    act(() => showToast({ actionLabel: "Rückgängig", onAction: onUndo, text: "Todo gelöscht" }));

    expect(useToastStore.getState().dialogs).toHaveLength(1);
    expect(screen.getAllByText("Todo gelöscht")).toHaveLength(1);
    fireEvent.press(screen.getByRole("button", { name: "Rückgängig" }));
    expect(onUndo).toHaveBeenCalledTimes(1);
  });
});
