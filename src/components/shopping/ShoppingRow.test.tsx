import { fireEvent, screen } from "@testing-library/react-native";
import { useAuthStore } from "../../store/auth.store";
import { renderWithProviders as render } from "../../test/render";
import { ShoppingItem } from "../../types";
import { ShoppingRow } from "./ShoppingRow";

const ME = { displayName: "Kiran", id: "me" };
const LEA = { displayName: "Lea", id: "lea" };

function makeItem(overrides: Partial<ShoppingItem> = {}): ShoppingItem {
  return {
    checked: false,
    checkedAt: null,
    checkedBy: null,
    createdAt: "2026-12-09T10:00:00.000Z",
    createdBy: ME,
    id: "i1",
    marked: false,
    name: "Milch",
    note: "bio",
    quantity: "2 Stück",
    shoppingListId: "l1",
    ...overrides
  };
}

function renderRow(item: ShoppingItem, editing = false) {
  const handlers = { onCommit: jest.fn(), onDetails: jest.fn(), onEndEdit: jest.fn(), onMark: jest.fn(), onStartEdit: jest.fn(), onToggle: jest.fn() };
  render(<ShoppingRow editing={editing} item={item} {...handlers} />);
  return handlers;
}

beforeEach(() => {
  useAuthStore.setState({ user: { ...ME, email: "kiran@example.com" } as never });
});

describe("ShoppingRow", () => {
  it("shows name and quantity and ticks the item off", () => {
    const handlers = renderRow(makeItem());

    expect(screen.getByText("Milch")).toBeOnTheScreen();
    expect(screen.getByText("2 Stück, bio")).toBeOnTheScreen();

    fireEvent.press(screen.getByRole("checkbox", { name: "Milch abhaken" }));
    expect(handlers.onToggle).toHaveBeenCalledWith(expect.objectContaining({ id: "i1" }));
  });

  it("marks, starts editing and opens details on long press", () => {
    const handlers = renderRow(makeItem());

    fireEvent.press(screen.getByRole("button", { name: "Milch markieren" }));
    fireEvent.press(screen.getByRole("button", { name: "Milch bearbeiten" }));
    fireEvent(screen.getByRole("button", { name: "Milch bearbeiten" }), "longPress");

    expect(handlers.onMark).toHaveBeenCalledTimes(1);
    expect(handlers.onStartEdit).toHaveBeenCalledTimes(1);
    expect(handlers.onDetails).toHaveBeenCalledTimes(1);
  });

  it("shows who wrote the item down only when it was the other person", () => {
    renderRow(makeItem({ createdBy: LEA }));
    expect(screen.getByLabelText("Von Lea")).toBeOnTheScreen();

    screen.unmount();
    renderRow(makeItem());
    expect(screen.queryByLabelText(/^Von /)).toBeNull();
  });

  it("hides the star on checked items", () => {
    renderRow(makeItem({ checked: true, checkedBy: ME }));

    expect(screen.getByRole("checkbox", { name: "Milch wieder offen" })).toBeChecked();
    expect(screen.queryByRole("button", { name: "Milch markieren" })).toBeNull();
  });

  it("commits the typed text once and ends editing", () => {
    const handlers = renderRow(makeItem(), true);
    const input = screen.getByLabelText("Eintrag bearbeiten");

    fireEvent.changeText(input, "Hafermilch");
    fireEvent(input, "submitEditing");
    fireEvent(input, "blur");

    expect(handlers.onCommit).toHaveBeenCalledTimes(1);
    expect(handlers.onCommit).toHaveBeenCalledWith(expect.objectContaining({ id: "i1" }), "Hafermilch");
    expect(handlers.onEndEdit).toHaveBeenCalledTimes(1);
  });

  // Regression: a tap on another row removes the input without a blur event, the typed text was lost.
  it("saves the typed text when another row takes over the edit", () => {
    const handlers = { onCommit: jest.fn(), onDetails: jest.fn(), onEndEdit: jest.fn(), onMark: jest.fn(), onStartEdit: jest.fn(), onToggle: jest.fn() };
    const item = makeItem();
    const { rerender } = render(<ShoppingRow editing item={item} {...handlers} />);
    fireEvent.changeText(screen.getByLabelText("Eintrag bearbeiten"), "Hafermilch");

    rerender(<ShoppingRow editing={false} item={item} {...handlers} />);

    expect(handlers.onCommit).toHaveBeenCalledTimes(1);
    expect(handlers.onCommit).toHaveBeenCalledWith(item, "Hafermilch");
  });
});
