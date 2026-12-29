import { useContextMenuStore, MenuItem } from "../../../desktop/contextMenu.store";
import { isTempId } from "../../../offline/tempId";
import { Todo } from "../../../types";
import { ArrowRight, CheckCircle2, RotateCcw, Trash2 } from "../../ui/icons";

export type TodoMenuActions = {
  moveToTomorrow: (todo: Todo) => void;
  remove: (todo: Todo) => void;
  toggle: (todo: Todo) => void;
};

/** The right click menu of a todo. Empty for read only entries and for a todo that is still being created. */
export function todoMenuItems(todo: Todo, { moveToTomorrow, remove, toggle }: TodoMenuActions): MenuItem[] {
  if (todo.source || isTempId(todo.id)) return [];
  const done = todo.status === "DONE";

  return [
    { icon: done ? RotateCcw : CheckCircle2, label: done ? "Wieder öffnen" : "Erledigt", onSelect: () => toggle(todo) },
    ...(done ? [] : [{ icon: ArrowRight, label: "Auf morgen verschieben", onSelect: () => moveToTomorrow(todo) }]),
    { danger: true, icon: Trash2, label: "Löschen", onSelect: () => remove(todo) }
  ];
}

/** Opens that menu at a point of the window. */
export function useTodoMenu(actions: TodoMenuActions) {
  return (todo: Todo, x: number, y: number) => {
    const items = todoMenuItems(todo, actions);
    if (items.length) useContextMenuStore.getState().open({ items, x, y });
  };
}

export type OpenTodoMenu = ReturnType<typeof useTodoMenu>;
