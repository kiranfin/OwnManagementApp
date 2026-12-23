import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders } from "../../test/render";
import { ToastCard } from "./ToastCard";

jest.mock("../../hooks/useReducedMotion", () => ({ useReducedMotion: () => true }));

describe("ToastCard", () => {
  it("shows the text and runs the action from its pill", () => {
    const onAction = jest.fn();
    renderWithProviders(<ToastCard onAction={onAction} toast={{ actionLabel: "Rückgängig", durationMs: 5000, expiresAt: Date.now() + 5000, id: 1, onAction: jest.fn(), text: "Todo gelöscht", tone: "deleted" }} />);

    expect(screen.getByText("Todo gelöscht")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Rückgängig" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("has no button without an action", () => {
    renderWithProviders(<ToastCard onAction={jest.fn()} toast={{ durationMs: 5000, expiresAt: Date.now() + 5000, id: 2, text: "Gespeichert", tone: "success" }} />);

    expect(screen.getByText("Gespeichert")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
