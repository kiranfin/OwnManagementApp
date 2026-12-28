import { Todo } from "../../types";
import { MatchSheet } from "../tischtennis/MatchSheet";
import { BottomSheet } from "../ui/BottomSheet";
import { ExternalTodoSheet } from "./ExternalTodoSheet";
import { TodoDetailBody } from "./TodoDetailBody";
import { TodoDetailForm } from "./todoForm";
import { useTodoDraft } from "./useTodoDraft";

export { detailFormToUpdate } from "./todoForm";
export type { TodoDetailForm } from "./todoForm";

export function TodoDetailSheet({
  onClose,
  onDelete,
  onSave,
  onTakeOver,
  onToggle,
  takingOver,
  todo
}: {
  onClose: () => void;
  onDelete: (todo: Todo) => void;
  onSave: (todo: Todo, form: TodoDetailForm) => void;
  /** Turns a Samsung Calendar entry into a real todo. */
  onTakeOver?: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  takingOver?: boolean;
  todo: Todo | null;
}) {
  const { form, patch, save } = useTodoDraft(todo, onSave);

  if (!todo || !form) return null;
  if (todo.source === "tischtennis") return <MatchSheet onClose={onClose} todo={todo} />;
  if (todo.source) return <ExternalTodoSheet onClose={onClose} onTakeOver={onTakeOver} takingOver={takingOver} todo={todo} />;

  const closeAndSave = () => {
    save();
    onClose();
  };

  return (
    <BottomSheet desktop="panel" onClose={closeAndSave} ownClose>
      <TodoDetailBody form={form} onChange={patch} onClose={closeAndSave} onDelete={onDelete} onToggle={onToggle} todo={todo} />
    </BottomSheet>
  );
}
