import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { detailFormToUpdate, TodoDetailSheet } from "./TodoDetailSheet";

type TodoEditorProps = { onClose: () => void; todoId: string | null };

/** The normal todo sheet for a todo opened from outside the todo list (a submission, a search result). */
export function TodoEditor({ onClose, todoId }: TodoEditorProps) {
  const todos = useTodos();
  const actions = useTodoActions();
  const todo = todoId ? (todos.data?.find((entry) => entry.id === todoId) ?? null) : null;

  return (
    <TodoDetailSheet
      onClose={onClose}
      onDelete={(entry) => actions.removeTodo(entry, onClose)}
      onSave={(entry, form) => actions.update(entry, detailFormToUpdate(form))}
      onToggle={actions.toggle}
      todo={todo}
    />
  );
}
