import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders } from "../../test/render";
import { MAX_SUBTASKS, SubtaskEntry, SubtaskList } from "./SubtaskList";

const entries: SubtaskEntry[] = [
  { done: true, id: "a", title: "Eins" },
  { done: false, id: "b", title: "Zwei" }
];

function renderList(overrides: Partial<Parameters<typeof SubtaskList>[0]> = {}) {
  const props = { entries, onAdd: jest.fn(), onMove: jest.fn(), onRemove: jest.fn(), onRename: jest.fn(), onToggle: jest.fn(), ...overrides };
  renderWithProviders(<SubtaskList {...props} />);
  return props;
}

describe("SubtaskList", () => {
  it("shows the progress and ticks a subtask", () => {
    const props = renderList();

    expect(screen.getByText("1/2")).toBeTruthy();
    fireEvent.press(screen.getByRole("checkbox", { name: "Zwei" }));

    expect(props.onToggle).toHaveBeenCalledWith(entries[1]);
  });

  it("adds from the add row and keeps it empty for the next one", () => {
    const props = renderList();
    const input = screen.getByLabelText("Unteraufgabe hinzufügen");

    fireEvent.changeText(input, "  Drei ");
    fireEvent(input, "submitEditing");

    expect(props.onAdd).toHaveBeenCalledWith("Drei");
    expect(input.props.value).toBe("");
  });

  it("renames on submit and keeps the old title when emptied", () => {
    const props = renderList();
    const input = screen.getByLabelText("Unteraufgabe Zwei");

    fireEvent.changeText(input, "Zwei neu");
    fireEvent(input, "submitEditing");
    fireEvent.changeText(input, " ");
    fireEvent(input, "blur");

    expect(props.onRename).toHaveBeenCalledTimes(1);
    expect(props.onRename).toHaveBeenCalledWith(entries[1], "Zwei neu");
  });

  it("reorders in the sort mode", () => {
    const props = renderList();

    fireEvent.press(screen.getByRole("button", { name: "Sortieren" }));
    fireEvent.press(screen.getByRole("button", { name: "Zwei nach oben" }));

    expect(props.onMove).toHaveBeenCalledWith(entries[1], -1);
  });

  it("removes with the x", () => {
    const props = renderList();

    fireEvent.press(screen.getByRole("button", { name: "Eins entfernen" }));

    expect(props.onRemove).toHaveBeenCalledWith(entries[0]);
  });

  it("hides the add row at the limit", () => {
    const full = Array.from({ length: MAX_SUBTASKS }, (_, index) => ({ done: false, id: String(index), title: `Punkt ${index}` }));
    renderList({ entries: full });

    expect(screen.queryByLabelText("Unteraufgabe hinzufügen")).toBeNull();
    expect(screen.getByText(`Höchstens ${MAX_SUBTASKS} Unteraufgaben`)).toBeTruthy();
  });
});
