import { Pressable, View } from "react-native";
import { HouseholdTask } from "../../types";
import { ListGroup } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { TodoCheck } from "../ui/Checkbox";
import { CheckCircle2 } from "../ui/icons";
import { useTokens } from "../../theme/useTokens";
import { householdDaysUntil } from "./householdTask";

type TodayHouseholdCardProps = {
  loading: boolean;
  onComplete: (task: HouseholdTask) => void;
  onOpen: (task: HouseholdTask) => void;
  onShowAll: () => void;
  /** The first few tasks, already sorted by due date. */
  tasks: HouseholdTask[];
};

/** Status of a task in words, with the tone that colors it. */
export function householdStatusText(task: HouseholdTask): { label: string; tone: "danger" | "accent" | "muted" } {
  const days = householdDaysUntil(task.nextDueAt);
  if (days === null) return { label: "Offen", tone: "muted" };
  if (days < 0) return { label: `${Math.abs(days)} ${Math.abs(days) === 1 ? "Tag" : "Tage"} drüber`, tone: "danger" };
  if (days === 0 || (task.nextDueAt && new Date(task.nextDueAt) <= new Date())) return { label: "Heute fällig", tone: "accent" };
  if (days === 1) return { label: "Morgen", tone: "muted" };
  return { label: `in ${days} Tagen`, tone: "muted" };
}

/** Heute widget: the next household tasks as rows with a round check. */
export function TodayHouseholdCard({ loading, onComplete, onOpen, onShowAll, tasks }: TodayHouseholdCardProps) {
  const tokens = useTokens();

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between px-1">
        <Text variant="h5">Haushalt</Text>
        <Pressable accessibilityRole="link" hitSlop={10} onPress={onShowAll}>
          <Text tone="accent" variant="labelS">
            Alle
          </Text>
        </Pressable>
      </View>
      {tasks.length ? (
        <ListGroup>
          {tasks.map((task) => {
            const status = householdStatusText(task);

            return (
              <View className={`min-h-14 flex-row items-center gap-1 pl-1 pr-4 ${loading ? "opacity-60" : ""}`} key={task.id}>
                <TodoCheck accessibilityLabel={`${task.title} erledigen`} done={false} onPress={() => onComplete(task)} overdue={status.tone === "danger"} />
                <Pressable accessibilityRole="button" className="min-w-0 flex-1 py-2" onPress={() => onOpen(task)}>
                  <Text numberOfLines={1} variant="body">
                    {task.title}
                  </Text>
                  <Text tone={status.tone} variant="bodyS">
                    {status.label}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </ListGroup>
      ) : (
        <View className="min-h-14 flex-row items-center justify-center gap-2 rounded-md border border-line bg-surface p-4">
          <CheckCircle2 color={tokens.successText} size={18} />
          <Text tone="muted" variant="body">
            Alles sauber geplant.
          </Text>
        </View>
      )}
    </View>
  );
}
