import { Fragment } from "react";
import { Pressable, View } from "react-native";
import { HouseholdTask } from "../../types";
import { TodayWidget, TodayWidgetHeader, TodayWidgetLink } from "../today/TodayWidget";
import { TodoCheck } from "../ui/Checkbox";
import { Home } from "../ui/icons";
import { Text } from "../ui/Text";
import { householdDaysUntil } from "./householdTask";

const TONE = "green";
const PREVIEW_COUNT = 3;

type TodayHouseholdWidgetProps = {
  loading: boolean;
  onComplete: (task: HouseholdTask) => void;
  onOpen: (task: HouseholdTask) => void;
  onShowAll: () => void;
  /** Every task, sorted by due date. The widget shows the first few. */
  tasks: HouseholdTask[];
};

/** Status of a task in words, with the tone that colors it. */
function statusText(task: HouseholdTask): { label: string; tone: "danger" | "success" | "muted" } {
  const days = householdDaysUntil(task.nextDueAt);
  if (days === null) return { label: "Offen", tone: "muted" };
  if (days < 0) return { label: `${Math.abs(days)} ${Math.abs(days) === 1 ? "Tag" : "Tage"} drüber`, tone: "danger" };
  if (days === 0 || (task.nextDueAt && new Date(task.nextDueAt) <= new Date())) return { label: "Heute", tone: "success" };
  if (days === 1) return { label: "Morgen", tone: "muted" };
  return { label: `in ${days} Tagen`, tone: "muted" };
}

function TaskRow({ loading, onComplete, onOpen, task }: { loading: boolean; onComplete: () => void; onOpen: () => void; task: HouseholdTask }) {
  const status = statusText(task);

  return (
    <View className={`-ml-2.5 flex-row items-center gap-1 ${loading ? "opacity-60" : ""}`}>
      <TodoCheck accessibilityLabel={`${task.title} erledigen`} done={false} onPress={onComplete} overdue={status.tone === "danger"} />
      <Pressable accessibilityRole="button" className="min-h-11 min-w-0 flex-1 flex-row items-center gap-2 active:opacity-70" onPress={onOpen}>
        <Text className="min-w-0 flex-1" numberOfLines={1} variant="body">
          {task.title}
        </Text>
        <Text tone={status.tone} variant="labelS">
          {status.label}
        </Text>
      </Pressable>
    </View>
  );
}

/** Haushalt on Heute: the next tasks on a light inset, each with a round check to complete it. */
export function TodayHouseholdWidget({ loading, onComplete, onOpen, onShowAll, tasks }: TodayHouseholdWidgetProps) {
  const shown = tasks.slice(0, PREVIEW_COUNT);

  return (
    <TodayWidget tone={TONE}>
      <TodayWidgetHeader icon={Home} right={<TodayWidgetLink label="Alle" onPress={onShowAll} tone={TONE} />} title="Haushalt" tone={TONE} />
      <View className="rounded-md bg-surface px-3 py-1">
        {shown.length ? (
          shown.map((task, index) => (
            <Fragment key={task.id}>
              {index > 0 ? <View className="h-px bg-line" /> : null}
              <TaskRow loading={loading} onComplete={() => onComplete(task)} onOpen={() => onOpen(task)} task={task} />
            </Fragment>
          ))
        ) : (
          <Text className="py-3" tone="muted" variant="body">
            Alles sauber geplant
          </Text>
        )}
      </View>
    </TodayWidget>
  );
}
