import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Todo } from "../../types";
import { BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { TodoCheck } from "../ui/Checkbox";
import { IconButton } from "../ui/IconButton";
import { Check, RotateCcw, Trash2, X } from "../ui/icons";
import { Input } from "../ui/Input";
import { TodoDetailForm } from "./todoForm";
import { LanePill, TodoFormFields } from "./TodoFormFields";
import { todoSheetContent } from "./todoSheetLayout";
import { SavedTodoSubtasks } from "./TodoSubtasks";

type TodoDetailBodyProps = {
  form: TodoDetailForm;
  onChange: (changes: Partial<TodoDetailForm>) => void;
  /** Saves what was typed and closes the sheet. */
  onClose: () => void;
  onDelete: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  todo: Todo;
};

/** What the detail sheet of a todo shows: lane, title, subtasks, the form fields and the button that completes it. */
export function TodoDetailBody({ form, onChange, onClose, onDelete, onToggle, todo }: TodoDetailBodyProps) {
  const tokens = useTokens();
  const done = todo.status === "DONE";

  return (
    <BottomSheetScrollView contentContainerStyle={todoSheetContent}>
      <View className="flex-row items-center justify-between">
        <LanePill lane={form.lane} />
        <View className="flex-row gap-2">
          <IconButton accessibilityLabel="Löschen" icon={Trash2} onPress={() => onDelete(todo)} tone="sunken" />
          <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} tone="sunken" />
        </View>
      </View>

      <View className="flex-row items-start gap-3">
        <TodoCheck accessibilityLabel={done ? "Wieder öffnen" : "Als erledigt markieren"} done={done} onPress={() => onToggle(todo)} />
        <Input
          accessibilityLabel="Titel"
          className={`flex-1 py-2 text-[22px] font-bold leading-7 text-ink ${done ? "line-through opacity-50" : ""}`}
          multiline
          onChangeText={(title) => onChange({ title })}
          placeholder="Titel"
          placeholderTextColor={tokens.inkMuted}
          value={form.title}
        />
      </View>

      <SavedTodoSubtasks todo={todo} />

      <TodoFormFields form={form} onChange={onChange} />

      <Button
        block
        icon={done ? RotateCcw : Check}
        onPress={() => {
          onToggle(todo);
          if (!done) onClose();
        }}
        variant={done ? "secondary" : "primary"}
      >
        {done ? "Wieder öffnen" : "Als erledigt markieren"}
      </Button>
    </BottomSheetScrollView>
  );
}
