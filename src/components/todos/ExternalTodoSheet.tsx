import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Clock, ListTodo, TextAlignStart, X } from "../ui/icons";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { Todo } from "../../types";
import { formatRangeWithTimes } from "../../utils/todoRange";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { SourceBadge } from "./SourceBadge";
import { todoSheetStyles } from "./TodoFormFields";

/**
 * Read-only detail view for entries that come from the device calendar. "Als Todo übernehmen" turns the
 * entry into a real todo; the calendar entry is hidden from then on.
 */
export function ExternalTodoSheet({
  onClose,
  onTakeOver,
  takingOver = false,
  todo
}: {
  onClose: () => void;
  onTakeOver?: (todo: Todo) => void;
  takingOver?: boolean;
  todo: Todo;
}) {
  const colors = useThemeColors();
  const when = formatRangeWithTimes(todo);

  return (
    <BottomSheet onClose={onClose}>
      <BottomSheetScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          {todo.source ? <SourceBadge source={todo.source} /> : <View />}
          <Pressable
            accessibilityLabel="Schließen"
            accessibilityRole="button"
            onPress={onClose}
            style={[styles.closeButton, { backgroundColor: colors.input }]}
          >
            <X color={colors.textSoft} size={17} />
          </Pressable>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>{todo.title}</Text>

        {when ? (
          <View style={styles.infoRow}>
            <Clock color={colors.muted} size={16} strokeWidth={2.2} />
            <Text style={[styles.infoText, { color: colors.textSoft }]}>{when}</Text>
          </View>
        ) : null}

        {todo.description ? (
          <View style={styles.infoRow}>
            <TextAlignStart color={colors.muted} size={16} strokeWidth={2.2} />
            <Text style={[styles.infoText, { color: colors.textSoft }]}>{todo.description}</Text>
          </View>
        ) : null}

        <Text style={[styles.hint, { color: colors.muted }]}>
          {onTakeOver
            ? "Dieser Termin kommt aus deinem Samsung Kalender. Übernimm ihn als Todo, um Lane, Erinnerung und den Rest selbst zu setzen."
            : "Dieser Termin kommt aus deinem Samsung Kalender. Änderungen machst du dort."}
        </Text>

        {onTakeOver ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: takingOver, disabled: takingOver }}
            disabled={takingOver}
            onPress={() => onTakeOver(todo)}
            style={[todoSheetStyles.bottomButton, { backgroundColor: colors.primary, opacity: takingOver ? 0.7 : 1 }]}
          >
            {takingOver ? <ActivityIndicator color={colors.onAccent} /> : <ListTodo color={colors.onAccent} size={18} strokeWidth={2.4} />}
            <Text style={[todoSheetStyles.bottomButtonText, { color: colors.onAccent }]}>Als Todo übernehmen</Text>
          </Pressable>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  closeButton: {
    alignItems: "center",
    borderRadius: radius.sm,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xl,
    paddingHorizontal: 20,
    paddingTop: spacing.sm
  },
  hint: {
    ...typography.meta
  },
  infoRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.sm
  },
  infoText: {
    ...typography.body,
    flex: 1
  },
  title: {
    ...typography.title
  },
  topRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  }
});
