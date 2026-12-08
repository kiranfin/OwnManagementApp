import { View } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { useTokens } from "../../theme/useTokens";
import { HouseholdTask } from "../../types";
import { completedByText } from "../../utils/people";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Check, Pencil, Trash2 } from "../ui/icons";
import { Text } from "../ui/Text";
import { assigneeLabel } from "./assignment";
import { HouseholdIcon, householdIconValue } from "./HouseholdIcon";
import { householdDueState, householdNextDueLabel, householdRecurrenceText, householdTimeLabel } from "./householdTask";

type HouseholdTaskDetailSheetProps = {
  loading: boolean;
  onClose: () => void;
  onComplete: (task: HouseholdTask) => void;
  onDelete?: (task: HouseholdTask) => void;
  onEdit?: (task: HouseholdTask) => void;
  task: HouseholdTask | null;
};

/** Sheet for one routine: recurrence, next due date and the actions complete, edit and delete. */
export function HouseholdTaskDetailSheet({ loading, onClose, onComplete, onDelete, onEdit, task }: HouseholdTaskDetailSheetProps) {
  const tokens = useTokens();
  const myId = useAuthStore((auth) => auth.user?.id);
  if (!task) return null;

  const state = householdDueState(task);
  const done = state.kind === "doneToday";
  const time = householdTimeLabel(task.nextDueAt);
  const completedBy = completedByText(task, myId);
  const recurrence = time ? `${householdRecurrenceText(task)}, ${time}` : householdRecurrenceText(task);

  return (
    <BottomSheet onClose={onClose} title={task.title} visible>
      <View className="gap-4 px-5 pb-6">
        <View className="flex-row items-center gap-3 rounded-md bg-surface-sunken p-3.5">
          <View className="size-12 items-center justify-center rounded-sm bg-tag-blue">
            <HouseholdIcon color={tokens.tagBlueText} icon={householdIconValue(task)} size={24} textStyle={{ fontSize: 24, lineHeight: 28 }} />
          </View>
          <View className="min-w-0 flex-1 gap-0.5">
            <Text variant="h6">{recurrence}</Text>
            <Text tone="muted" variant="bodyS">
              Nächste Fälligkeit: {householdNextDueLabel(task)}
            </Text>
            <Text tone={state.tone} variant="labelS">
              {state.label}
            </Text>
            {task.shared ? (
              <Text tone="muted" variant="bodyS">
                {`Zuständig: ${assigneeLabel(task, myId).text}`}
              </Text>
            ) : null}
            {task.shared && completedBy ? (
              <Text tone="muted" variant="bodyS">
                {completedBy}
              </Text>
            ) : null}
          </View>
        </View>

        {task.description ? (
          <Text tone="soft" variant="body">
            {task.description}
          </Text>
        ) : null}

        <View className="flex-row gap-2">
          {onEdit ? (
            <Button disabled={loading} icon={Pencil} onPress={() => onEdit(task)} variant="outline">
              Bearbeiten
            </Button>
          ) : null}
          <Button disabled={done} icon={Check} loading={loading} onPress={() => onComplete(task)} style={{ flex: 1 }}>
            {done ? "Erledigt" : "Erledigt markieren"}
          </Button>
        </View>
        {onDelete ? (
          <Button disabled={loading} icon={Trash2} onPress={() => onDelete(task)} variant="danger-text">
            Löschen
          </Button>
        ) : null}
      </View>
    </BottomSheet>
  );
}
