import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { CreateTodoInput } from "../../api/todos.api";
import { useTokens } from "../../theme/useTokens";
import { PriorityLane } from "../../types";
import { describeQuickDate, parseQuickTodo } from "../../utils/parseQuickTodo";
import { toIsoDate } from "../../utils/todoDates";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { Plus, Sparkles, X } from "../ui/icons";
import { Input, InputRef } from "../ui/Input";
import { Text } from "../ui/Text";
import { laneShortName, laneSoftColor } from "./lanes";
import { applyParsedTitle, detailFormToCreate, emptyTodoForm, TodoDetailForm } from "./todoForm";
import { LanePill, TodoFormFields } from "./TodoFormFields";
import { DraftTodoSubtasks } from "./TodoSubtasks";
import { repeatLabel } from "./recurrence";
import { todoSheetContent } from "./todoSheetLayout";

type CreateTodoSheetProps = {
  defaultLane: PriorityLane;
  onClose: () => void;
  onSubmit: (input: CreateTodoInput) => void;
};

/** Same layout as the edit sheet; additionally offers to take over "morgen 14 Uhr" etc. typed into the title. */
export function CreateTodoSheet({ defaultLane, onClose, onSubmit }: CreateTodoSheetProps) {
  const tokens = useTokens();
  const titleRef = useRef<InputRef>(null);
  const [form, setForm] = useState<TodoDetailForm>(() => emptyTodoForm(defaultLane));

  useEffect(() => {
    const timeout = setTimeout(() => titleRef.current?.focus(), 250);
    return () => clearTimeout(timeout);
  }, []);

  const patch = (changes: Partial<TodoDetailForm>) => setForm((current) => ({ ...current, ...changes }));
  const parsed = useMemo(() => parseQuickTodo(form.title), [form.title]);
  const suggestion = (parsed.date || parsed.lane || parsed.repeat) && parsed.title !== form.title.trim() ? parsed : null;
  const canSubmit = Boolean(form.title.trim());

  const suggestionLabel = suggestion
    ? [
        suggestion.date ? describeQuickDate(suggestion.date, suggestion.time) : null,
        suggestion.repeat ? repeatLabel(applyParsedTitle(form, suggestion).repeat, suggestion.date ? toIsoDate(suggestion.date) : "") : null,
        suggestion.lane ? laneShortName(suggestion.lane) : null
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  const submit = () => {
    if (!canSubmit) return;
    // Recognized date words are applied automatically unless a date was already picked by hand.
    const finalForm = suggestion && !form.startDate ? applyParsedTitle(form, suggestion) : form;
    onSubmit(detailFormToCreate(finalForm));
  };

  return (
    <BottomSheet onClose={onClose} ownClose>
      <BottomSheetScrollView contentContainerStyle={todoSheetContent}>
        <View className="flex-row items-center justify-between">
          <LanePill lane={form.lane} />
          <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} tone="sunken" />
        </View>

        <View className="flex-row items-start gap-3">
          <View className="mt-0.5 size-7 rounded-full" style={{ backgroundColor: laneSoftColor(form.lane, tokens) }} />
          <Input
            accessibilityLabel="Titel"
            blurOnSubmit
            className="flex-1 py-0 text-[22px] font-bold leading-7 text-ink"
            multiline
            onChangeText={(title) => patch({ title })}
            placeholder="Was steht an?"
            placeholderTextColor={tokens.inkMuted}
            ref={titleRef}
            returnKeyType="done"
            value={form.title}
          />
        </View>

        {suggestion ? (
          <Pressable
            accessibilityRole="button"
            className="min-h-11 flex-row items-center gap-2 rounded-sm bg-accent-soft px-3 active:opacity-70"
            onPress={() => setForm((current) => applyParsedTitle(current, suggestion))}
          >
            <Sparkles color={tokens.accentText} size={16} />
            <Text className="flex-1" numberOfLines={1} tone="accent" variant="labelS">
              Erkannt: {suggestionLabel}
            </Text>
            <Text tone="accent" variant="labelS">
              Übernehmen
            </Text>
          </Pressable>
        ) : null}

        <DraftTodoSubtasks onChange={(subtasks) => patch({ subtasks })} titles={form.subtasks} />

        <TodoFormFields form={form} onChange={patch} />

        <Button block disabled={!canSubmit} icon={Plus} onPress={submit}>
          Hinzufügen
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
