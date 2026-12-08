import { Pressable, View } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { useTokens } from "../../theme/useTokens";
import { HouseholdTask } from "../../types";
import { Check } from "../ui/icons";
import { Text } from "../ui/Text";
import { HouseholdIcon, householdIconValue } from "./HouseholdIcon";
import { statusInk, statusTextTone } from "./householdStatusStyle";
import { householdDueState, householdStatusTone, householdTileStatus } from "./householdTask";
import { PersonBadge } from "./PersonBadge";

type HouseholdTaskTileProps = {
  loading: boolean;
  onComplete: () => void;
  onOpen: () => void;
  /** Shows whose turn it is or who did it. True while the user is in a household. */
  showPeople: boolean;
  task: HouseholdTask;
};

const tileClass = {
  danger: "border-danger-soft bg-danger-soft",
  warning: "border-warning-soft bg-warning-soft",
  success: "border-success-soft bg-success-soft",
  neutral: "border-line bg-surface"
};

/** The person on the icon corner: who finished it today, otherwise whose turn it is. None for both and private. */
function tilePerson(task: HouseholdTask, done: boolean) {
  if (!task.shared) return null;
  return done ? task.lastCompletedBy : task.assignee;
}

/** Tile of the Haushalt grid: icon, round check, title and one status line, tinted by how due the routine is. Done today gets a light green. */
export function HouseholdTaskTile({ loading, onComplete, onOpen, showPeople, task }: HouseholdTaskTileProps) {
  const tokens = useTokens();
  const myId = useAuthStore((auth) => auth.user?.id);
  const { kind } = householdDueState(task);
  const done = kind === "doneToday";
  const tone = householdStatusTone(kind);
  const status = householdTileStatus(task);
  const person = showPeople ? tilePerson(task, done) : null;

  return (
    <Pressable
      accessibilityLabel={`${task.title}, ${status}`}
      accessibilityRole="button"
      className={`min-h-[144px] flex-1 justify-between gap-3 rounded-md border py-3.5 pl-3.5 pr-2.5 active:opacity-80 ${done ? "border-success-soft bg-transparent" : tileClass[tone]}`}
      onPress={onOpen}
    >
      <View className="flex-row items-start justify-between">
        <View className={`size-12 items-center justify-center rounded-sm ${done ? "bg-success-soft" : tone === "neutral" ? "bg-surface-sunken" : "bg-surface"}`}>
          <HouseholdIcon color={done ? tokens.successText : statusInk(tone, tokens)} icon={householdIconValue(task)} size={26} textStyle={{ fontSize: 24, lineHeight: 28 }} />
          {person ? (
            <View className="absolute -bottom-2 -right-2 rounded-full border-2 border-surface">
              <PersonBadge mine={person.id === myId} person={person} />
            </View>
          ) : null}
        </View>
        <Pressable
          accessibilityLabel={done ? `${task.title} ist heute erledigt` : `${task.title} als erledigt markieren`}
          accessibilityRole="button"
          className={`-mr-0.5 -mt-1.5 size-11 items-center justify-center ${loading ? "opacity-40" : ""}`}
          disabled={loading || done}
          onPress={onComplete}
        >
          <View className={`size-[30px] items-center justify-center rounded-full ${done ? "bg-success" : "border-2 border-line-strong"}`}>
            {done ? <Check color={tokens.onSuccess} size={16} strokeWidth={3} /> : null}
          </View>
        </Pressable>
      </View>
      <View className="gap-0.5 pr-1">
        <Text numberOfLines={2} tone={done ? "muted" : "ink"} variant="h6">
          {task.title}
        </Text>
        <Text numberOfLines={1} tone={done ? "success" : statusTextTone[tone]} variant="labelS">
          {status}
        </Text>
      </View>
    </Pressable>
  );
}
