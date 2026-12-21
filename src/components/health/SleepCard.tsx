import { View } from "react-native";
import { useSleepNights, useSleepSettings } from "../../hooks/useSleep";
import { useSleepStore } from "../../store/sleep.store";
import { useTokens } from "../../theme/useTokens";
import { formatDuration, goalGapLabel, isoToClock } from "../../utils/sleep";
import { ChevronRight, Moon } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { PressableScale } from "../ui/PressableScale";
import { Text } from "../ui/Text";

/** Sleep of the shown day under the steps: how long, against the goal, and from when to when. Before the first start it invites to set it up. Board "Tagebuch". */
export function SleepCard({ day, onOpen }: { day: string; onOpen: () => void }) {
  const tokens = useTokens();
  const setupDone = useSleepStore((state) => state.setupDone);
  const { goalMin } = useSleepSettings();
  const night = useSleepNights(day, day, setupDone).data?.find((entry) => entry.day === day && !entry.ignored);
  const summary = !setupDone ? "Aus der Handynutzung berechnet, ohne Uhr" : night ? goalGapLabel(night.asleepMin, goalMin) : "Noch keine Nacht erkannt";

  return (
    <PressableScale
      accessibilityHint="Öffnet den Schlaf"
      accessibilityLabel={night ? `Schlaf, ${formatDuration(night.asleepMin)}` : "Schlaf"}
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-md border border-line bg-surface px-4 py-3.5"
      onPress={onOpen}
    >
      <IconTile icon={Moon} size={36} tone="night" />
      <View className="min-w-0 flex-1">
        <Text variant="h6">Schlaf</Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {night ? `${summary}, ${isoToClock(night.bedAt)} bis ${isoToClock(night.wakeAt)}` : summary}
        </Text>
      </View>
      {night ? (
        <Text tabular variant="h5">
          {formatDuration(night.asleepMin)}
        </Text>
      ) : null}
      <ChevronRight color={tokens.inkMuted} size={20} />
    </PressableScale>
  );
}
