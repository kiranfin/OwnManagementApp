import { useEffect, useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Check, RotateCcw, Trash2, X } from "../ui/icons";
import { useThemeColors } from "../../store/theme.store";
import { Todo } from "../../types";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { ExternalTodoSheet } from "./ExternalTodoSheet";
import { laneColor } from "./lanes";
import { TodoCheck } from "./TodoCheck";
import { TodoDetailForm, todoToForm } from "./todoForm";
import { LanePill, TodoFormFields, todoSheetStyles as styles } from "./TodoFormFields";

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
  const colors = useThemeColors();
  const [form, setForm] = useState<TodoDetailForm | null>(null);
  const initialForm = useRef<TodoDetailForm | null>(null);

  // Reset only when a different todo is opened, so background refetches don't wipe unsaved edits.
  useEffect(() => {
    const next = todo ? todoToForm(todo) : null;
    initialForm.current = next;
    setForm(next);
  }, [todo?.id]);

  if (!todo || !form) return null;
  if (todo.source) return <ExternalTodoSheet onClose={onClose} onTakeOver={onTakeOver} takingOver={takingOver} todo={todo} />;

  const done = todo.status === "DONE";
  const accent = laneColor(form.lane, colors);
  const patch = (changes: Partial<TodoDetailForm>) => setForm((current) => (current ? { ...current, ...changes } : current));

  const closeAndSave = () => {
    if (form.title.trim() && initialForm.current && !sameForm(form, initialForm.current)) onSave(todo, form);
    onClose();
  };

  return (
    <BottomSheet onClose={closeAndSave}>
      <BottomSheetScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <LanePill lane={form.lane} />
          <View style={styles.topActions}>
            <Pressable
              accessibilityLabel="Löschen"
              accessibilityRole="button"
              onPress={() => onDelete(todo)}
              style={[styles.iconButton, { backgroundColor: colors.dangerSoft }]}
            >
              <Trash2 color={colors.danger} size={17} />
            </Pressable>
            <Pressable
              accessibilityLabel="Schließen"
              accessibilityRole="button"
              onPress={closeAndSave}
              style={[styles.iconButton, { backgroundColor: colors.input }]}
            >
              <X color={colors.textSoft} size={17} />
            </Pressable>
          </View>
        </View>

        <View style={styles.titleRow}>
          <View style={styles.titleCheck}>
            <TodoCheck checked={done} color={accent} onToggle={() => onToggle(todo)} size={28} />
          </View>
          <TextInput
            accessibilityLabel="Titel"
            multiline
            onChangeText={(title) => patch({ title })}
            placeholder="Titel…"
            placeholderTextColor={colors.muted}
            style={[
              styles.title,
              { color: colors.text, opacity: done ? 0.5 : 1, textDecorationLine: done ? "line-through" : "none" }
            ]}
            value={form.title}
          />
        </View>

        <TodoFormFields form={form} onChange={patch} />

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            onToggle(todo);
            if (!done) closeAndSave();
          }}
          style={[styles.bottomButton, { backgroundColor: done ? colors.input : colors.primary }]}
        >
          {done ? <RotateCcw color={colors.text} size={18} strokeWidth={2.4} /> : <Check color={colors.onAccent} size={18} strokeWidth={2.6} />}
          <Text style={[styles.bottomButtonText, { color: done ? colors.text : colors.onAccent }]}>{done ? "Wieder öffnen" : "Als erledigt markieren"}</Text>
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
