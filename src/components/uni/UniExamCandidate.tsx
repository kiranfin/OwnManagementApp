import { View } from "react-native";
import { UniEvent } from "../../types";
import { formatClock, formatDayLabel } from "../../utils/todoDates";
import { eventTile } from "../../utils/uniEvents";
import { Button } from "../ui/Button";
import { Text } from "../ui/Text";
import { UniCourseTile } from "./UniCourseTile";

type UniExamCandidateProps = {
  event: UniEvent;
  onDismiss: (event: UniEvent) => void;
  onPromote: (event: UniEvent) => void;
};

/** An ILIAS date that looks like an exam. Nothing counts as an exam before the user says so. */
export function UniExamCandidate({ event, onDismiss, onPromote }: UniExamCandidateProps) {
  return (
    <View className="gap-2.5 rounded-md border border-line bg-surface p-3.5">
      <View className="flex-row items-start gap-3">
        <UniCourseTile {...eventTile(event)} />
        <View className="min-w-0 flex-1 gap-0.5">
          <Text variant="labelS">In ILIAS gefunden</Text>
          <Text tone="muted" variant="bodyS">
            {`"${event.title}" am ${formatDayLabel(event.startAt)}, ${formatClock(event.startAt)}. In C@MPUS bist du dafür nicht angemeldet.`}
          </Text>
        </View>
      </View>
      <View className="flex-row gap-2 pl-[52px]">
        <Button onPress={() => onPromote(event)} size="sm" variant="secondary">
          Als Prüfung übernehmen
        </Button>
        <Button onPress={() => onDismiss(event)} size="sm" variant="ghost">
          Ignorieren
        </Button>
      </View>
    </View>
  );
}
