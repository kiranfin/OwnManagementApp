import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Todo } from "../../types";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { TodoCheck } from "../ui/Checkbox";
import { Check, RotateCcw, Trash2, X } from "../ui/icons";
import { MatchSheet } from "../tischtennis/MatchSheet";
import { Input } from "../ui/Input";
import { ExternalTodoSheet } from "./ExternalTodoSheet";
import { TodoDetailForm, todoToForm } from "./todoForm";
import { LanePill, TodoFormFields } from "./TodoFormFields";
import { SavedTodoSubtasks } from "./TodoSubtasks";
import { todoSheetContent } from "./todoSheetLayout";

export { detailFormToUpdate } from "./todoForm";
export type { TodoDetailForm } from "./todoForm";

function sameForm(a: TodoDetailForm, b: TodoDetailForm) {
  return JSON.stringify(a) === JSON.stringify(b);
}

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
  const tokens = useTokens();
  const [form, setForm] = useState<TodoDetailForm | null>(null);
  const initialForm = useRef<TodoDetailForm | null>(null);

  // Reset only when a different todo is opened, so background refetches don't wipe unsaved edits.
  useEffect(() => {
    const next = todo ? todoToForm(todo) : null;
    initialForm.current = next;
    setForm(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see the comment above, the todo object changes on every refetch
  }, [todo?.id]);

  if (!todo || !form) return null;
  if (todo.source === "tischtennis") return <MatchSheet onClose={onClose} todo={todo} />;
  if (todo.source) return <ExternalTodoSheet onClose={onClose} onTakeOver={onTakeOver} takingOver={takingOver} todo={todo} />;

  const done = todo.status === "DONE";
  const patch = (changes: Partial<TodoDetailForm>) => setForm((current) => (current ? { ...current, ...changes } : current));

  const closeAndSave = () => {
    if (form.title.trim() && initialForm.current && !sameForm(form, initialForm.current)) onSave(todo, form);
    onClose();
  };

  return (
    <BottomSheet desktop="panel" onClose={closeAndSave} ownClose>
      <BottomSheetScrollView contentContainerStyle={todoSheetContent}>
        <View className="flex-row items-center justify-between">
          <LanePill lane={form.lane} />
          <View className="flex-row gap-2">
            <IconButton accessibilityLabel="Löschen" icon={Trash2} onPress={() => onDelete(todo)} tone="sunken" />
            <IconButton accessibilityLabel="Schließen" icon={X} onPress={closeAndSave} tone="sunken" />
          </View>
        </View>

        <View className="flex-row items-start gap-3">
          <TodoCheck accessibilityLabel={done ? "Wieder öffnen" : "Als erledigt markieren"} done={done} onPress={() => onToggle(todo)} />
          <Input
            accessibilityLabel="Titel"
            className={`flex-1 py-2 text-[22px] font-bold leading-7 text-ink ${done ? "line-through opacity-50" : ""}`}
            multiline
            onChangeText={(title) => patch({ title })}
            placeholder="Titel"
            placeholderTextColor={tokens.inkMuted}
            value={form.title}
          />
        </View>

        <SavedTodoSubtasks todo={todo} />

        <TodoFormFields form={form} onChange={patch} />

        <Button
          block
          icon={done ? RotateCcw : Check}
          onPress={() => {
            onToggle(todo);
            if (!done) closeAndSave();
          }}
          variant={done ? "secondary" : "primary"}
        >
          {done ? "Wieder öffnen" : "Als erledigt markieren"}
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
