import { Pressable, StyleSheet, Text, View } from "react-native";
import { Clock, TextAlignStart, X } from "../ui/icons";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { Todo } from "../../types";
import { formatClock, formatDayLabel } from "../../utils/todoDates";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { SourceBadge } from "./SourceBadge";

function whenLabel(todo: Todo) {
  if (!todo.startAt) return "";
  const start = formatClock(todo.startAt);
  const time = todo.endAt ? `${start} – ${formatClock(todo.endAt)}` : start;
  return `${formatDayLabel(todo.startAt)}, ${time}`;
}

/** Read-only detail view for entries that come from the device calendar. */
export function ExternalTodoSheet({ onClose, todo }: { onClose: () => void; todo: Todo }) {
  const colors = useThemeColors();
  const when = whenLabel(todo);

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

        <Text style={[styles.hint, { color: colors.muted }]}>Dieser Termin kommt aus deinem Samsung Kalender. Änderungen machst du dort.</Text>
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
