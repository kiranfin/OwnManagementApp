import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check, Pencil, Trash2, X } from "lucide-react-native";
import { BottomSheet } from "../ui/BottomSheet";
import { useThemeColors } from "../../store/theme.store";
import { HouseholdTask } from "../../types";
import { HouseholdIcon, householdIconValue } from "./HouseholdIcon";
import { householdDueState, householdRecurrenceLabel } from "./HouseholdTaskTile";

function nextDueLabel(task: HouseholdTask) {
  if (!task.nextDueAt) return "Noch nicht geplant";
  const date = new Date(task.nextDueAt);
  const day = date.toLocaleDateString("de-DE", { day: "2-digit", month: "short" });
  const time = `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
  return `${day}, ${time}`;
}

export function HouseholdTaskDetailSheet({
  loading,
  onClose,
  onComplete,
  onDelete,
  onEdit,
  task
}: {
  loading: boolean;
  onClose: () => void;
  onComplete: (task: HouseholdTask) => void;
  onDelete?: (task: HouseholdTask) => void;
  onEdit?: (task: HouseholdTask) => void;
  task: HouseholdTask | null;
}) {
  const colors = useThemeColors();

  if (!task) return null;

  const state = householdDueState(task, colors);
  const completeDisabled = loading || state.done;

  return (
    <BottomSheet onClose={onClose} visible={Boolean(task)}>
      <View style={styles.sheetContent}>
        <View style={styles.sheetHeader}>
          <View style={styles.detailHeaderText}>
            <Text style={[styles.sheetKicker, { color: colors.muted }]}>Haushalt</Text>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>{task.title}</Text>
          </View>
          <Pressable onPress={onClose} style={[styles.closeButton, { backgroundColor: colors.input }]}>
            <X color={colors.muted} size={15} />
          </Pressable>
        </View>

        <View style={[styles.detailPanel, { backgroundColor: colors.input }]}>
          <View style={[styles.detailIcon, { backgroundColor: state.tone }]}>
            <HouseholdIcon color={state.color} icon={householdIconValue(task)} size={24} textStyle={styles.detailIconText} />
          </View>
          <View style={styles.detailCopy}>
            <Text style={[styles.detailTitle, { color: colors.text }]}>{householdRecurrenceLabel(task)}</Text>
            <Text style={[styles.detailMeta, { color: colors.muted }]}>Nächste Fälligkeit: {nextDueLabel(task)}</Text>
          </View>
        </View>

        {task.description ? <Text style={[styles.description, { color: colors.muted }]}>{task.description}</Text> : null}

        <View style={styles.detailActions}>
          {onEdit ? (
            <Pressable
              disabled={loading}
              onPress={() => onEdit(task)}
              style={({ pressed }) => [
                styles.detailActionSecondary,
                { backgroundColor: colors.input, opacity: pressed ? 0.75 : 1 }
              ]}
            >
              <Pencil color={colors.text} size={17} />
            </Pressable>
          ) : null}

          <Pressable
            disabled={completeDisabled}
            onPress={() => onComplete(task)}
            style={({ pressed }) => [
              styles.detailActionPrimary,
              { backgroundColor: colors.primary, opacity: completeDisabled ? 0.45 : pressed ? 0.78 : 1 }
            ]}
          >
            <Check color="#FFFFFF" size={17} />
            <Text style={styles.detailActionPrimaryText}>{state.done ? "Noch nicht fällig" : "Erledigt"}</Text>
          </Pressable>

          {onDelete ? (
            <Pressable
              disabled={loading}
              onPress={() => onDelete(task)}
              style={({ pressed }) => [
                styles.detailActionSecondary,
                { backgroundColor: `${colors.danger}14`, opacity: pressed ? 0.75 : 1 }
              ]}
            >
              <Trash2 color={colors.danger} size={17} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  closeButton: {
    alignItems: "center",
    borderRadius: 15,
    height: 30,
    justifyContent: "center",
    width: 30
  },
  description: {
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 21
  },
  detailActionPrimary: {
    alignItems: "center",
    borderRadius: 16,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 50
  },
  detailActionPrimaryText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900"
  },
  detailActionSecondary: {
    alignItems: "center",
    borderRadius: 16,
    height: 50,
    justifyContent: "center",
    width: 54
  },
  detailActions: {
    flexDirection: "row",
    gap: 10
  },
  detailCopy: {
    flex: 1,
    gap: 3
  },
  detailHeaderText: {
    flex: 1,
    paddingRight: 12
  },
  detailIcon: {
    alignItems: "center",
    borderRadius: 17,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  detailIconText: {
    fontSize: 24,
    lineHeight: 28
  },
  detailMeta: {
    fontSize: 13,
    fontWeight: "800"
  },
  detailPanel: {
    alignItems: "center",
    borderRadius: 20,
    flexDirection: "row",
    gap: 12,
    padding: 14
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: "900"
  },
  sheetContent: {
    gap: 18,
    paddingBottom: 22,
    paddingHorizontal: 20
  },
  sheetHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  sheetKicker: {
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  sheetTitle: {
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 31
  }
});
