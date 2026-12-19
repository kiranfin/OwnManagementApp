import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Tokens } from "../../theme/palette";
import { HouseholdTask } from "../../types";
import { Check, Users } from "../ui/icons";
import { Text } from "../ui/Text";
import { HouseholdIcon, householdIconValue } from "./HouseholdIcon";
import { DueKind, householdDueState, householdRecurrenceText, householdTimeLabel } from "./householdTask";
import { PressableScale } from "../ui/PressableScale";

type TileStyle = { bg: string; icon: keyof Tokens; tone: "danger" | "muted" | "success" | "warning" };

/** Tint of the icon tile and the due pill by state: overdue red, due amber, scheduled ahead green, open grey. */
const TILE_STYLE: Record<DueKind, TileStyle> = {
  doneToday: { bg: "bg-success-soft", icon: "successText", tone: "success" },
  due: { bg: "bg-warning-soft", icon: "warningText", tone: "warning" },
  open: { bg: "bg-tag-stone", icon: "inkMuted", tone: "muted" },
  overdue: { bg: "bg-danger-soft", icon: "dangerText", tone: "danger" },
  upcoming: { bg: "bg-success-soft", icon: "successText", tone: "success" }
};

/** Tasks that are not due yet count as ok on Heute: their check is filled and cannot be pressed. */
export function isHouseholdOk(task: HouseholdTask) {
  const kind = householdDueState(task).kind;
  return kind === "upcoming" || kind === "doneToday";
}

type TodayHouseholdTileProps = {
  loading: boolean;
  onComplete: () => void;
  onOpen: () => void;
  task: HouseholdTask;
};

/** Compact task card of the Haushalt widget (three in a row): icon tile, round check, title, recurrence and due pill. */
export function TodayHouseholdTile({ loading, onComplete, onOpen, task }: TodayHouseholdTileProps) {
  const tokens = useTokens();
  const state = householdDueState(task);
  const style = TILE_STYLE[state.kind];
  const ok = isHouseholdOk(task);
  const time = householdTimeLabel(task.nextDueAt);
  const recurrence = householdRecurrenceText(task);

  return (
    <PressableScale accessibilityRole="button" className="min-h-[150px] w-[31%] gap-2 rounded-md border border-line bg-surface p-3" onPress={onOpen}>
      <View className="flex-row items-start justify-between">
        <View className={`size-[34px] items-center justify-center rounded-sm ${style.bg}`}>
          <HouseholdIcon color={tokens[style.icon]} icon={householdIconValue(task)} size={18} textStyle={{ fontSize: 18, lineHeight: 22 }} />
        </View>
        <Pressable
          accessibilityLabel={ok ? `${task.title} ist ok` : `${task.title} als erledigt markieren`}
          accessibilityRole="button"
          className={`size-[30px] items-center justify-center rounded-full border-[1.5px] ${ok ? "border-success bg-success" : "border-line-strong bg-surface"} ${loading && !ok ? "opacity-45" : ""}`}
          disabled={loading || ok}
          hitSlop={8}
          onPress={onComplete}
        >
          <Check color={ok ? tokens.onSuccess : tokens.inkSoft} size={15} strokeWidth={2.6} />
        </Pressable>
      </View>
      <View className="gap-0.5">
        <Text numberOfLines={2} variant="labelS">
          {task.title}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="caption">
          {time ? `${recurrence}, ${time}` : recurrence}
        </Text>
      </View>
      <View className="mt-auto flex-row items-center justify-between gap-1">
        <View className={`shrink rounded-full px-2 py-0.5 ${style.bg}`}>
          <Text numberOfLines={1} tone={style.tone} variant="caption">
            {state.label}
          </Text>
        </View>
        {task.shared ? <Users accessibilityLabel="Geteilt" color={tokens.inkMuted} size={14} /> : null}
      </View>
    </PressableScale>
  );
}
