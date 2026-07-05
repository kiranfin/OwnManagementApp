import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check, MoreHorizontal } from "lucide-react-native";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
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

export function HouseholdTaskTile({
  loading,
  onComplete,
  onOpen,
  task
}: {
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

  return (
    <Pressable
      onLongPress={onOpen}
      onPress={onOpen}
      style={({ pressed }) => [
        styles.taskTile,
        {
          backgroundColor: colors.card,
          borderColor: state.done ? colors.border : state.color,
          opacity: pressed ? 0.76 : 1
        }
      ]}
    >
      <View style={styles.tileTopRow}>
        <View style={[styles.tileIcon, { backgroundColor: state.tone }]}>
          <HouseholdIcon color={state.color} icon={householdIconValue(task)} size={18} textStyle={styles.tileIconText} />
        </View>
        <Pressable
          hitSlop={8}
          onPress={(event) => {
            event.stopPropagation();
            onOpen();
          }}
          style={[styles.moreButton, { backgroundColor: colors.input }]}
        >
          <MoreHorizontal color={colors.muted} size={14} />
        </Pressable>
      </View>

      <Text numberOfLines={2} style={[styles.tileTitle, { color: colors.text }]}>
        {task.title}
      </Text>
      <View style={styles.tileMetaBlock}>
        <Text numberOfLines={1} style={[styles.tileMeta, { color: colors.muted }]}>
          {recurrence}
        </Text>
        {time ? (
          <Text numberOfLines={1} style={[styles.tileTime, { color: colors.muted }]}>
            {time}
          </Text>
        ) : null}
      </View>

      <View style={styles.tileFooter}>
        <Text numberOfLines={1} style={[styles.tileDue, { color: state.color }]}>
          {state.label}
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={(event) => {
            event.stopPropagation();
            onComplete();
          }}
          style={[
            styles.tileCheck,
            {
              backgroundColor: state.done ? colors.successSoft : state.color,
              opacity: disabled && !state.done ? 0.45 : 1
            }
          ]}
        >
          <Check color={state.done ? colors.success : "#FFFFFF"} size={14} strokeWidth={3} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  moreButton: {
    alignItems: "center",
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    width: 24
  },
  taskTile: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
    minHeight: 166,
    padding: 10,
    width: "31%"
  },
  tileCheck: {
    alignItems: "center",
    borderRadius: 12,
    height: 28,
    justifyContent: "center",
    width: 28
  },
  tileDue: {
    flex: 1,
    fontSize: 11,
    fontWeight: "900"
  },
  tileFooter: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
    marginTop: "auto"
  },
  tileIcon: {
    alignItems: "center",
    borderRadius: 13,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  tileIconText: {
    fontSize: 18,
    lineHeight: 22
  },
  tileMeta: {
    fontSize: 11,
    fontWeight: "800",
    lineHeight: 14
  },
  tileMetaBlock: {
    gap: 1,
    minHeight: 29
  },
  tileTime: {
    fontSize: 12,
    fontWeight: "900",
    lineHeight: 14
  },
  tileTitle: {
    fontSize: 13,
    fontWeight: "900",
    lineHeight: 17,
    minHeight: 34
  },
  tileTopRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  }
});
