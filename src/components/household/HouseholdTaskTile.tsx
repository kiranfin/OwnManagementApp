import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check } from "../ui/icons";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { radius, spacing } from "../../theme/tokens";
import { HouseholdTask } from "../../types";
import { HouseholdIcon, householdIconValue } from "./HouseholdIcon";

function startOfDay(value: Date | string) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function householdDaysUntil(date: string | null) {
  if (!date) return null;
  return Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / 86_400_000);
}

export function householdTimeLabel(nextDueAt: string | null) {
  if (!nextDueAt) return null;
  const date = new Date(nextDueAt);
  if (Number.isNaN(date.getTime())) return null;
  return `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
}

function parseHouseholdDate(nextDueAt: string | null) {
  if (!nextDueAt) return null;
  const date = new Date(nextDueAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function householdRecurrenceText(task: Pick<HouseholdTask, "interval" | "recurrenceType">) {
  if (task.recurrenceType === "DAILY") return "Täglich";
  if (task.recurrenceType === "WEEKLY") return "Wöchentlich";
  if (task.recurrenceType === "MONTHLY") return "Monatlich";
  if (task.interval === 14) return "Alle 2 Wochen";
  return `Alle ${task.interval ?? "?"} Tage`;
}

export function householdRecurrenceLabel(task: Pick<HouseholdTask, "interval" | "nextDueAt" | "recurrenceType">) {
  const recurrence =
    householdRecurrenceText(task);
  const time = householdTimeLabel(task.nextDueAt);

  return time ? `${recurrence} - ${time}` : recurrence;
}

export function householdDueState(task: HouseholdTask, colors: AppColors) {
  const date = parseHouseholdDate(task.nextDueAt);
  const days = householdDaysUntil(task.nextDueAt);
  const time = householdTimeLabel(task.nextDueAt);
  const now = new Date();

  if (!date || days === null) return { color: colors.muted, done: false, label: "Offen", tone: colors.input };
  if (days < 0) return { color: colors.danger, done: false, label: `${Math.abs(days)}d überfällig`, tone: `${colors.danger}18` };
  if (date <= now) return { color: colors.warning, done: false, label: "Fällig", tone: `${colors.warning}18` };
  if (days === 0) return { color: colors.success, done: true, label: time ? `ab ${time}` : "Heute", tone: `${colors.success}18` };
  if (days === 1) return { color: colors.success, done: true, label: "Morgen", tone: `${colors.success}18` };
  return { color: colors.success, done: true, label: `in ${days}d`, tone: `${colors.success}18` };
}

export function sortHouseholdTasks(tasks: HouseholdTask[]) {
  return [...tasks].sort((a, b) => {
    const aDate = parseHouseholdDate(a.nextDueAt);
    const bDate = parseHouseholdDate(b.nextDueAt);
    if (!aDate) return 1;
    if (!bDate) return -1;
    return aDate.getTime() - bDate.getTime();
  });
}

function dueTextColor(state: ReturnType<typeof householdDueState>, colors: AppColors) {
  if (state.done) return colors.successText;
  if (state.color === colors.danger) return colors.dangerText;
  if (state.color === colors.warning) return colors.warningText;
  return colors.muted;
}

export function HouseholdTaskTile({
  columns = 3,
  loading,
  onComplete,
  onOpen,
  task
}: {
  /** 3 for the compact preview on Heute, 2 for the full grid on the Haushalt screen. */
  columns?: 2 | 3;
  loading: boolean;
  onComplete: () => void;
  onOpen: () => void;
  task: HouseholdTask;
}) {
  const colors = useThemeColors();
  const state = householdDueState(task, colors);
  const disabled = loading || state.done;
  const recurrence = householdRecurrenceText(task);
  const time = householdTimeLabel(task.nextDueAt);
  const large = columns === 2;

  return (
    <Pressable
      accessibilityRole="button"
      onLongPress={onOpen}
      onPress={onOpen}
      style={({ pressed }) => [
        styles.taskTile,
        large ? styles.taskTileLarge : styles.taskTileCompact,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.76 : 1 }
      ]}
    >
      <View style={styles.tileTopRow}>
        <View style={[styles.tileIcon, large && styles.tileIconLarge, { backgroundColor: state.tone }]}>
          <HouseholdIcon color={state.color} icon={householdIconValue(task)} size={large ? 20 : 18} textStyle={styles.tileIconText} />
        </View>
        <Pressable
          accessibilityLabel={state.done ? "Erledigt" : "Als erledigt markieren"}
          accessibilityRole="button"
          disabled={disabled}
          hitSlop={8}
          onPress={(event) => {
            event.stopPropagation();
            onComplete();
          }}
          style={[
            styles.tileCheck,
            large && styles.tileCheckLarge,
            state.done
              ? { backgroundColor: colors.success, borderColor: colors.success }
              : { backgroundColor: colors.card, borderColor: colors.border },
            loading && !state.done && styles.tileCheckLoading
          ]}
        >
          <Check color={state.done ? "#FFFFFF" : colors.textSoft} size={large ? 17 : 15} strokeWidth={2.6} />
        </Pressable>
      </View>

      <View style={styles.tileText}>
        <Text numberOfLines={2} style={[styles.tileTitle, large && styles.tileTitleLarge, { color: colors.text }]}>
          {task.title}
        </Text>
        <Text numberOfLines={1} style={[styles.tileMeta, { color: colors.muted }]}>
          {time ? `${recurrence} · ${time}` : recurrence}
        </Text>
      </View>

      <View style={styles.tileFooter}>
        <Text numberOfLines={1} style={[styles.tileDue, { backgroundColor: state.tone, color: dueTextColor(state, colors) }]}>
          {state.label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  taskTile: {
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm
  },
  taskTileCompact: {
    minHeight: 150,
    padding: spacing.md,
    width: "31%"
  },
  taskTileLarge: {
    borderRadius: radius.lg,
    gap: 10,
    minHeight: 156,
    padding: 14,
    width: "48%"
  },
  tileCheck: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1.5,
    height: 30,
    justifyContent: "center",
    width: 30
  },
  tileCheckLarge: {
    height: 36,
    width: 36
  },
  tileCheckLoading: {
    opacity: 0.45
  },
  tileDue: {
    borderRadius: radius.full,
    fontSize: 11,
    fontWeight: "600",
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  tileFooter: {
    alignItems: "flex-start",
    marginTop: "auto"
  },
  tileIcon: {
    alignItems: "center",
    borderRadius: 11,
    height: 34,
    justifyContent: "center",
    width: 34
  },
  tileIconLarge: {
    borderRadius: 13,
    height: 40,
    width: 40
  },
  tileIconText: {
    fontSize: 18,
    lineHeight: 22
  },
  tileMeta: {
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16
  },
  tileText: {
    gap: 2
  },
  tileTitle: {
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 18
  },
  tileTitleLarge: {
    fontSize: 15,
    lineHeight: 20
  },
  tileTopRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between"
  }
});
