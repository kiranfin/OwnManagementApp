import { act, renderHook } from "@testing-library/react-native";
import { Todo } from "../../types";
import { useTodoDraft } from "./useTodoDraft";

const todo = (id: string, title: string) => ({ description: null, endAt: null, id, priorityLane: "MAIN", reminderAt: null, startAt: null, title }) as Todo;
const first = todo("a", "Steuer");
const second = todo("b", "Einkaufen");

function renderDraft(saveOnLeave: boolean) {
  const onSave = jest.fn();
  const view = renderHook((shown: Todo | null) => useTodoDraft(shown, onSave, { saveOnLeave }), { initialProps: first as Todo | null });
  return { onSave, view };
}

describe("useTodoDraft", () => {
  it("saves what was typed when another todo takes the place of the shown one", () => {
    const { onSave, view } = renderDraft(true);
    act(() => view.result.current.patch({ title: "Steuer 2026" }));

    view.rerender(second);

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith(first, expect.objectContaining({ title: "Steuer 2026" }));
    expect(view.result.current.form?.title).toBe("Einkaufen");
  });

  it("saves once when a close follows the save", () => {
    const { onSave, view } = renderDraft(true);
    act(() => view.result.current.patch({ title: "Neu" }));

    act(() => view.result.current.save());
    view.rerender(null);

    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("does not save an untouched, an emptied or a discarded todo", () => {
    const { onSave, view } = renderDraft(true);
    view.rerender(second);
    act(() => view.result.current.patch({ title: "  " }));
    view.rerender(first);
    act(() => view.result.current.patch({ title: "Gelöscht" }));
    act(() => view.result.current.discard());
    view.unmount();

    expect(onSave).not.toHaveBeenCalled();
  });

  it("leaves saving to the close button of a sheet", () => {
    const { onSave, view } = renderDraft(false);
    act(() => view.result.current.patch({ title: "Neu" }));

    view.rerender(second);

    expect(onSave).not.toHaveBeenCalled();
  });
});
