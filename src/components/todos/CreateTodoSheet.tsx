import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Plus, Sparkles, X } from "../ui/icons";
import { CreateTodoInput } from "../../api/todos.api";
import { useThemeColors } from "../../store/theme.store";
import { PriorityLane } from "../../types";
import { describeQuickDate, parseQuickTodo } from "../../utils/parseQuickTodo";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { laneColor, laneShortName } from "./lanes";
import { applyParsedTitle, detailFormToCreate, emptyTodoForm, TodoDetailForm } from "./todoForm";
import { LanePill, TodoFormFields, todoSheetStyles } from "./TodoFormFields";
import { fonts } from "../../theme/fonts";

type CreateTodoSheetProps = {
  creating?: boolean;
  defaultLane: PriorityLane;
  onClose: () => void;
  onSubmit: (input: CreateTodoInput) => void;
};

/** Same layout as the edit sheet; additionally offers to take over "morgen 14 Uhr" etc. typed into the title. */
export function CreateTodoSheet({ creating = false, defaultLane, onClose, onSubmit }: CreateTodoSheetProps) {
  const colors = useThemeColors();
  const titleRef = useRef<TextInput>(null);
  const [form, setForm] = useState<TodoDetailForm>(() => emptyTodoForm(defaultLane));

  useEffect(() => {
    const timeout = setTimeout(() => titleRef.current?.focus(), 250);
    return () => clearTimeout(timeout);
  }, []);

  const patch = (changes: Partial<TodoDetailForm>) => setForm((current) => ({ ...current, ...changes }));
  const parsed = useMemo(() => parseQuickTodo(form.title), [form.title]);
  const suggestion = (parsed.date || parsed.lane) && parsed.title !== form.title.trim() ? parsed : null;
  const accent = laneColor(form.lane, colors);
  const canSubmit = Boolean(form.title.trim()) && !creating;

  const suggestionLabel = suggestion
    ? [suggestion.date ? describeQuickDate(suggestion.date, suggestion.time) : null, suggestion.lane ? laneShortName(suggestion.lane) : null]
        .filter(Boolean)
        .join(" · ")
    : "";

  const submit = () => {
    if (!canSubmit) return;
    // Recognized date words are applied automatically unless a date was already picked by hand.
    const finalForm = suggestion && !form.startDate ? applyParsedTitle(form, suggestion) : form;
    onSubmit(detailFormToCreate(finalForm));
  };

  return (
    <BottomSheet onClose={onClose}>
      <BottomSheetScrollView contentContainerStyle={todoSheetStyles.content}>
        <View style={todoSheetStyles.topRow}>
          <LanePill lane={form.lane} />
          <Pressable
            accessibilityLabel="Schließen"
            accessibilityRole="button"
            onPress={onClose}
            style={[todoSheetStyles.iconButton, { backgroundColor: colors.input }]}
          >
            <X color={colors.textSoft} size={17} />
          </Pressable>
        </View>

        <View style={todoSheetStyles.titleRow}>
          <View style={[todoSheetStyles.titleCheck, styles.checkPreview, { backgroundColor: `${accent}24` }]} />
          <TextInput
            accessibilityLabel="Titel"
            blurOnSubmit
            multiline
            onChangeText={(title) => patch({ title })}
            placeholder="Was steht an?"
            placeholderTextColor={colors.muted}
            ref={titleRef}
            returnKeyType="done"
            style={[todoSheetStyles.title, { color: colors.text }]}
            value={form.title}
          />
        </View>

        {suggestion ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setForm((current) => applyParsedTitle(current, suggestion))}
            style={[styles.suggestion, { backgroundColor: colors.accentSoft }]}
          >
            <Sparkles color={colors.primary} size={15} strokeWidth={2.2} />
            <Text numberOfLines={1} style={[styles.suggestionText, { color: colors.primary }]}>
              Erkannt: {suggestionLabel}
            </Text>
            <Text style={[styles.suggestionAction, { color: colors.primary }]}>Übernehmen</Text>
          </Pressable>
        ) : null}

        <TodoFormFields form={form} onChange={patch} />

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSubmit }}
          disabled={!canSubmit}
          onPress={submit}
          style={[todoSheetStyles.bottomButton, { backgroundColor: canSubmit ? colors.primary : colors.input }]}
        >
          <Plus color={canSubmit ? colors.onAccent : colors.muted} size={18} strokeWidth={2.6} />
          <Text style={[todoSheetStyles.bottomButtonText, { color: canSubmit ? colors.onAccent : colors.muted }]}>
            {creating ? "Wird hinzugefügt…" : "Hinzufügen"}
          </Text>
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  checkPreview: {
    borderRadius: 10,
    height: 28,
    width: 28
  },
  suggestion: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 8,
    minHeight: 44,
    marginTop: -6,
    paddingHorizontal: 12
  },
  suggestionAction: {
    fontSize: 13,
    fontFamily: fonts.bold
  },
  suggestionText: {
    flex: 1,
    fontSize: 13,
    fontFamily: fonts.semibold
  }
});
