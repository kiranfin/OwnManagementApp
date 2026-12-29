import { View } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { useTokens } from "../../theme/useTokens";
import { HouseholdTask, PersonRef } from "../../types";
import { relativeDayLabel } from "../../utils/people";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Check, Pencil, Trash2, X } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { Text } from "../ui/Text";
import { assigneeLabel } from "./assignment";
import { CompletionHistory } from "./CompletionHistory";
import { HouseholdIcon, householdIconValue } from "./HouseholdIcon";
import { statusInk, statusSurfaceClass, statusTextTone } from "./householdStatusStyle";
import {
  householdDueState,
  householdRecurrenceText,
  householdSheetDateLine,
  householdSheetHeadline,
  householdStatusTone,
  householdTimeLabel
} from "./householdTask";
import { Avatar } from "../ui/Avatar";

type HouseholdTaskDetailSheetProps = {
  /** Windows only: the grid stays usable beside the panel, and the panel also shows the history. */
  beside?: boolean;
  loading: boolean;
  onClose: () => void;
  onComplete: (task: HouseholdTask) => void;
  onDelete?: (task: HouseholdTask) => void;
  onEdit?: (task: HouseholdTask) => void;
  task: HouseholdTask | null;
};

/** One quiet row of the sheet: label left, value right, with the person's initials in front when there is one. */
function FactRow({ label, person, value }: { label: string; person?: PersonRef | null; value: string }) {
  return (
    <View className="min-h-12 flex-row items-center justify-between gap-3 border-t border-line py-2">
      <Text tone="muted" variant="body">
        {label}
      </Text>
      <View className="shrink flex-row items-center gap-2">
        {person ? <Avatar person={person} size={24} /> : null}
        <Text className="shrink" numberOfLines={1} variant="label">
          {value}
        </Text>
      </View>
    </View>
  );
}

/** Sheet for one routine: the status large, recurrence, who and when last, one button. Edit and delete are icons in the header. */
export function HouseholdTaskDetailSheet({ beside, loading, onClose, onComplete, onDelete, onEdit, task }: HouseholdTaskDetailSheetProps) {
  const tokens = useTokens();
  const myId = useAuthStore((auth) => auth.user?.id);
  if (!task) return null;

  const state = householdDueState(task);
  const done = state.kind === "doneToday";
  const tone = householdStatusTone(state.kind);
  const time = householdTimeLabel(task.nextDueAt);
  const recurrence = time ? `${householdRecurrenceText(task)}, ${time}` : householdRecurrenceText(task);
  const assignee = task.shared ? assigneeLabel(task, myId) : null;
  const lastDone = task.lastCompletedAt ? relativeDayLabel(task.lastCompletedAt) : null;

  return (
    <BottomSheet beside={beside} desktop="panel" onClose={onClose} ownClose={beside} visible>
      <BottomSheetScrollView contentContainerStyle={{ gap: 20, paddingBottom: 28, paddingHorizontal: 20, paddingTop: beside ? 16 : 8 }}>
        <View className="flex-row items-center gap-3">
          <View className={`size-12 items-center justify-center rounded-sm ${statusSurfaceClass[tone]}`}>
            <HouseholdIcon color={statusInk(tone, tokens)} icon={householdIconValue(task)} size={24} textStyle={{ fontSize: 24, lineHeight: 28 }} />
          </View>
          <Text className="flex-1" numberOfLines={2} variant="h3">
            {task.title}
          </Text>
          {onEdit ? <IconButton accessibilityLabel="Bearbeiten" disabled={loading} icon={Pencil} onPress={() => onEdit(task)} tone="plain" /> : null}
          {onDelete ? (
            <View className={beside ? "" : "-mr-2.5"}>
              <IconButton
                accessibilityLabel="Löschen"
                disabled={loading}
                icon={Trash2}
                onPress={() => onDelete(task)}
                tone="plain"
              />
            </View>
          ) : null}
          {beside ? (
            <View className="-mr-2.5">
              <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} tone="plain" />
            </View>
          ) : null}
        </View>

        <View className="gap-1">
          <Text tone={statusTextTone[tone]} variant="h2">
            {householdSheetHeadline(state)}
          </Text>
          <Text tone="muted" variant="body">
            {householdSheetDateLine(task)}
          </Text>
        </View>

        <View className="border-b border-line">
          <FactRow label="Wiederholung" value={recurrence} />
          {assignee ? <FactRow label="Zuständig" person={assignee.person} value={assignee.text} /> : null}
          {lastDone ? (
            <FactRow label="Zuletzt" person={task.shared ? task.lastCompletedBy : null} value={lastDone.charAt(0).toUpperCase() + lastDone.slice(1)} />
          ) : null}
        </View>

        {task.description ? (
          <Text tone="soft" variant="body">
            {task.description}
          </Text>
        ) : null}

        <Button block disabled={done} icon={Check} loading={loading} onPress={() => onComplete(task)}>
          {done ? "Heute erledigt" : "Erledigt"}
        </Button>

        {beside ? <CompletionHistory key={task.id} taskId={task.id} /> : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
