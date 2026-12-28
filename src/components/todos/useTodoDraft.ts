import { useEffect, useRef, useState } from "react";
import { Todo } from "../../types";
import { TodoDetailForm, todoToForm } from "./todoForm";

type Edit = { form: TodoDetailForm; initial: TodoDetailForm; todo: Todo };

type TodoDraftOptions = {
  /**
   * The sheet stands beside a page that stays usable (the side panel of the Windows app), so another todo can take its
   * place without a close. What was typed is then saved when the todo is left, however that happens.
   */
  saveOnLeave?: boolean;
};

/**
 * The form of the todo a detail sheet shows. Until something is typed it follows the todo, after that background
 * refetches don't wipe the unsaved edits. A different todo always starts from its own values.
 */
export function useTodoDraft(todo: Todo | null, onSave: (todo: Todo, form: TodoDetailForm) => void, { saveOnLeave = false }: TodoDraftOptions = {}) {
  const [edited, setEdited] = useState<Edit | null>(null);
  // The same as `edited`, but readable while the todo is being left and cleared as soon as it was saved.
  const pending = useRef<Edit | null>(null);
  const latest = useRef({ onSave, saveOnLeave });
  latest.current = { onSave, saveOnLeave };

  const save = () => {
    const edit = pending.current;
    pending.current = null;
    if (!edit || !edit.form.title.trim() || JSON.stringify(edit.initial) === JSON.stringify(edit.form)) return;
    latest.current.onSave(edit.todo, edit.form);
  };

  // Only when the todo is left. `save` reads refs, so the one of the first render is as good as the latest.
  useEffect(
    () => () => {
      if (latest.current.saveOnLeave) save();
      pending.current = null;
      setEdited(null);
    },
    [todo?.id]
  );

  const patch = (changes: Partial<TodoDetailForm>) => {
    if (!todo) return;
    const base = pending.current?.todo.id === todo.id ? pending.current : { form: todoToForm(todo), initial: todoToForm(todo), todo };
    pending.current = { ...base, form: { ...base.form, ...changes } };
    setEdited(pending.current);
  };

  return {
    /** Forgets what was typed, for a todo that is being deleted. */
    discard: () => {
      pending.current = null;
    },
    form: !todo ? null : edited?.todo.id === todo.id ? edited.form : todoToForm(todo),
    patch,
    /** Saves what was typed, if anything changed and there still is a title. */
    save
  };
}
