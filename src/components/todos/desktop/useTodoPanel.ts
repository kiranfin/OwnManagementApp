import { useIsFocused } from "@react-navigation/native";
import { useEffect, useState } from "react";
import type { TodosScreenState } from "../../../screens/todos/useTodosScreen";
import { Todo } from "../../../types";
import { detailFormToUpdate } from "../todoForm";
import { useTodoDraft } from "../useTodoDraft";

/**
 * What the side panel of Todos shows: a todo or a day. Another one takes its place without closing the panel, what was
 * typed into the todo before is saved then.
 */
export function useTodoPanel(screen: TodosScreenState) {
  const { actions, all, selectedId, selectedTodo, setSelectedId } = screen;
  const [day, setDay] = useState<Date | null>(null);
  // Read only entries have their own dialog, the panel is for real todos.
  const todo = selectedTodo && !selectedTodo.source ? selectedTodo : null;
  const draft = useTodoDraft(todo, (edited, form) => {
    if (all.some((entry) => entry.id === edited.id)) actions.update(edited, detailFormToUpdate(form));
  }, { saveOnLeave: true });
  const focused = useIsFocused();

  const clear = () => {
    setSelectedId(null);
    setDay(null);
  };

  // A panel stays on its page: leaving it for another one closes it.
  useEffect(() => {
    if (focused) return;
    setSelectedId(null);
    setDay(null);
  }, [focused, setSelectedId]);

  return {
    close: () => {
      draft.save();
      clear();
    },
    day,
    draft,
    openDay: (next: Date) => {
      setSelectedId(null);
      setDay(next);
    },
    openTodo: (next: Todo) => {
      setSelectedId(next.id);
      if (!next.source) setDay(null);
    },
    /** Deletes with "Rückgängig"; the panel closes if it showed that todo. */
    remove: (target: Todo) => {
      actions.removeTodo(target, () => {
        if (target.id !== selectedId) return;
        draft.discard();
        setSelectedId(null);
      });
    },
    todo
  };
}

export type TodoPanelState = ReturnType<typeof useTodoPanel>;
