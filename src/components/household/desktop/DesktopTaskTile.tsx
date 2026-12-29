import { Pressable, StyleSheet, View } from "react-native";
import { useTokens } from "../../../theme/useTokens";
import { HouseholdTask } from "../../../types";
import { Avatar } from "../../ui/Avatar";
import { Check } from "../../ui/icons";
import { Text } from "../../ui/Text";
import { HouseholdIcon, householdIconValue } from "../HouseholdIcon";
import { statusInk, statusTextTone } from "../householdStatusStyle";
import { householdDueState, householdStatusTone, householdTileStatus, tilePerson } from "../householdTask";

type DesktopTaskTileProps = {
  loading: boolean;
  onComplete: () => void;
  onOpen: () => void;
  selected: boolean;
  showPeople: boolean;
  task: HouseholdTask;
};

const tileClass = {
  danger: "border-danger-soft bg-danger-soft",
  warning: "border-warning-soft bg-warning-soft",
  success: "border-success-soft bg-success-soft",
  neutral: "border-line bg-surface"
};

/**
 * A routine in the wide grid: icon, title and status in one line, person and check at the end. The tile opens through a
 * target behind its content, a button around the check would nest buttons.
 */
export function DesktopTaskTile({ loading, onComplete, onOpen, selected, showPeople, task }: DesktopTaskTileProps) {
  const tokens = useTokens();
  const { kind } = householdDueState(task);
  const done = kind === "doneToday";
  const tone = householdStatusTone(kind);
  const status = householdTileStatus(task);
  const person = showPeople ? tilePerson(task, done) : null;

  return (
    <View className={`min-h-20 flex-row items-center gap-3 rounded-md border p-3.5 ${done ? "border-success-soft" : tileClass[tone]}`}>
      <Pressable
        accessibilityLabel={`${task.title}, ${status}`}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        className={`rounded-md ${selected ? "border-2 border-accent" : ""}`}
        onPress={onOpen}
        style={StyleSheet.absoluteFill}
      />
      <View className={`size-12 items-center justify-center rounded-sm ${done ? "bg-success-soft" : tone === "neutral" ? "bg-surface-sunken" : "bg-surface"}`} pointerEvents="none">
        <HouseholdIcon color={done ? tokens.successText : statusInk(tone, tokens)} icon={householdIconValue(task)} size={24} textStyle={{ fontSize: 22, lineHeight: 26 }} />
      </View>
      <View className="min-w-0 flex-1" pointerEvents="none">
        <Text numberOfLines={1} tone={done ? "muted" : "ink"} variant="h6">
          {task.title}
        </Text>
        <Text numberOfLines={1} tone={done ? "success" : statusTextTone[tone]} variant="labelS">
          {status}
        </Text>
      </View>
      {person ? (
        <View pointerEvents="none">
          <Avatar person={person} size={24} />
        </View>
      ) : null}
      <Pressable
        accessibilityLabel={done ? `${task.title} ist heute erledigt` : `${task.title} als erledigt markieren`}
        accessibilityRole="button"
        className={`size-9 items-center justify-center rounded-full ${loading ? "opacity-40" : ""}`}
        disabled={loading || done}
        onPress={onComplete}
      >
        <View className={`size-[26px] items-center justify-center rounded-full ${done ? "bg-success" : "border-2 border-line-strong"}`}>
          {done ? <Check color={tokens.onSuccess} size={14} strokeWidth={3} /> : null}
        </View>
      </Pressable>
    </View>
  );
}
