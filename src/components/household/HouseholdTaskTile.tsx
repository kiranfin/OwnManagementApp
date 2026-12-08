import { Pressable, View } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { useTokens } from "../../theme/useTokens";
import { HouseholdTask } from "../../types";
import { completedByText } from "../../utils/people";
import { Check, Repeat, Users } from "../ui/icons";
import { Text } from "../ui/Text";
import { AssigneeChip } from "./AssigneeChip";
import { assigneeLabel } from "./assignment";
import { HouseholdIcon, householdIconValue } from "./HouseholdIcon";
import { householdDueState, householdRecurrenceText, householdTimeLabel } from "./householdTask";

type HouseholdTaskTileProps = {
  loading: boolean;
  onComplete: () => void;
  onOpen: () => void;
  /** Shows who the routine is for. True while the user is in a household. */
  showPeople: boolean;
  task: HouseholdTask;
};

/** Square task card of the Haushalt grid: icon tile, round check, title, due text and recurrence. */
export function HouseholdTaskTile({ loading, onComplete, onOpen, showPeople, task }: HouseholdTaskTileProps) {
  const tokens = useTokens();
  const myId = useAuthStore((auth) => auth.user?.id);
  const state = householdDueState(task);
  const done = state.kind === "doneToday";
  const overdue = state.kind === "overdue";
  const time = householdTimeLabel(task.nextDueAt);
  const recurrence = householdRecurrenceText(task);
  const completedBy = task.shared ? completedByText(task, myId) : null;

  return (
    <Pressable
      accessibilityRole="button"
      className={`min-h-44 flex-1 gap-2.5 rounded-md border p-3.5 active:opacity-80 ${overdue ? "border-danger-text bg-surface" : done ? "border-line bg-transparent" : "border-line bg-surface"}`}
      onPress={onOpen}
    >
      <View className="flex-row items-start justify-between">
        <View className="size-10 items-center justify-center rounded-sm bg-tag-blue">
          <HouseholdIcon color={tokens.tagBlueText} icon={householdIconValue(task)} size={20} textStyle={{ fontSize: 18, lineHeight: 22 }} />
        </View>
        <Pressable
          accessibilityLabel={done ? `${task.title} wieder öffnen` : `${task.title} als erledigt markieren`}
          accessibilityRole="button"
          className={`size-9 items-center justify-center rounded-full ${done ? "border-2 border-accent bg-accent" : "border-2 border-line-strong"} ${loading ? "opacity-40" : ""}`}
          disabled={loading || done}
          hitSlop={6}
          onPress={onComplete}
        >
          {done ? <Check color={tokens.onAccent} size={18} strokeWidth={3} /> : null}
        </Pressable>
      </View>
      <View className="gap-0.5">
        <Text numberOfLines={2} variant="h6">
          {task.title}
        </Text>
        <Text numberOfLines={1} tone={state.tone} variant="bodyS">
          {state.kind === "upcoming" && time ? `${state.label}, ${time}` : state.label}
        </Text>
        {completedBy ? (
          <Text numberOfLines={1} tone="muted" variant="caption">
            {completedBy}
          </Text>
        ) : null}
      </View>
      <View className="mt-auto gap-2">
        <View className="flex-row items-center gap-1">
          <Repeat color={tokens.inkMuted} size={14} />
          <Text className="flex-1" numberOfLines={1} tone="muted" variant="caption">
            {recurrence}
          </Text>
          {task.shared ? <Users accessibilityLabel="Geteilt" color={tokens.inkMuted} size={14} /> : null}
        </View>
        {showPeople ? <AssigneeChip label={assigneeLabel(task, myId)} myId={myId} /> : null}
      </View>
    </Pressable>
  );
}
