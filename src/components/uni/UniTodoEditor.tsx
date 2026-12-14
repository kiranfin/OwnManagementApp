import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { detailFormToUpdate, TodoDetailSheet } from "../todos/TodoDetailSheet";

type UniTodoEditorProps = { onClose: () => void; todoId: string | null };

/** The normal todo sheet for a submission: change title, day and time, notes, tick it off or delete it. */
export function UniTodoEditor({ onClose, todoId }: UniTodoEditorProps) {
  const todos = useTodos();
  const actions = useTodoActions();
  const todo = todoId ? (todos.data?.find((entry) => entry.id === todoId) ?? null) : null;

  return (
    <TodoDetailSheet
      onClose={onClose}
      onDelete={(entry) => actions.confirmRemove(entry, onClose)}
      onSave={(entry, form) => actions.update(entry, detailFormToUpdate(form))}
      onToggle={actions.toggle}
      todo={todo}
    />
  );
}
