import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { HouseholdTask } from "../../types";
import { TodayWidget, TodayWidgetHeader, TodayWidgetLink, todayWidgetText } from "../today/TodayWidget";
import { CheckCircle2, Home } from "../ui/icons";
import { Text } from "../ui/Text";
import { isHouseholdOk, TodayHouseholdTile } from "./TodayHouseholdTile";

const TONE = "green";
const PREVIEW_COUNT = 3;

type TodayHouseholdWidgetProps = {
  /** Ids of the routines whose completion is on its way, only their tiles dim. */
  completing: ReadonlySet<string>;
  onComplete: (task: HouseholdTask) => void;
  /** Long press on the widget: a new routine. */
  onCreate: () => void;
  onOpen: (task: HouseholdTask) => void;
  onShowAll: () => void;
  /** Every task, sorted by due date. The widget shows the first few. */
  tasks: HouseholdTask[];
};

/**
 * Haushalt on Heute: the green widget with "x von y ok" and "Alle" in its header and up to three cards of a third
 * of the row each (a single task does not stretch).
 */
export function TodayHouseholdWidget({ completing, onComplete, onCreate, onOpen, onShowAll, tasks }: TodayHouseholdWidgetProps) {
  const tokens = useTokens();
  const shown = tasks.slice(0, PREVIEW_COUNT);
  const okCount = tasks.filter(isHouseholdOk).length;
  const summary = (
    <View className="flex-row items-center gap-3">
      <Text className={todayWidgetText[TONE]} variant="caption">{`${okCount} von ${tasks.length} ok`}</Text>
      <TodayWidgetLink label="Alle" onPress={onShowAll} tone={TONE} />
    </View>
  );

  return (
    <TodayWidget createLabel="Aufgabe anlegen" onCreate={onCreate} tone={TONE}>
      <TodayWidgetHeader icon={Home} right={summary} title="Haushalt" tone={TONE} />
      {shown.length ? (
        <View className="flex-row gap-2.5">
          {shown.map((task) => (
            <TodayHouseholdTile key={task.id} loading={completing.has(task.id)} onComplete={() => onComplete(task)} onOpen={() => onOpen(task)} task={task} />
          ))}
        </View>
      ) : (
        <View className="min-h-[92px] flex-row items-center justify-center gap-2 rounded-md border border-line bg-surface p-3.5">
          <CheckCircle2 color={tokens.success} size={16} />
          <Text tone="muted" variant="body">
            Alles sauber geplant
          </Text>
        </View>
      )}
    </TodayWidget>
  );
}
