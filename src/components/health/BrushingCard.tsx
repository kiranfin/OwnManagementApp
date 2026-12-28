import { View } from "react-native";
import { isToothbrushSupported } from "../../health/toothbrush";
import { useBrushingGoal, useBrushingHistory } from "../../hooks/useBrushing";
import { useBrushStore } from "../../store/brush.store";
import { useTokens } from "../../theme/useTokens";
import { brushingToday } from "../../utils/brushing";
import { ChevronRight } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { PressableScale } from "../ui/PressableScale";
import { Text } from "../ui/Text";
import { ToothIcon } from "../ui/ToothIcon";
import { BrushingDots } from "./BrushingDots";
import { brushingSummary } from "./brushingText";

/** Brushing of the shown day under the sleep: the times and one circle per brushing the day wants. Board "Tagebuch". */
export function BrushingCard({ day, onOpen }: { day: string; onOpen: () => void }) {
  const tokens = useTokens();
  const connected = useBrushStore((state) => state.status !== null);
  const { perDay } = useBrushingGoal();
  const today = brushingToday();
  // Before 05:00 the Tagebuch is already a day ahead, the brushing of the night still counts for the day before.
  const shown = day > today ? today : day;
  const { byDay } = useBrushingHistory(shown);
  const sessions = byDay?.get(shown) ?? [];
  // Without a brush and without anything ever entered the row points at connecting one, where the phone can.
  const unused = isToothbrushSupported() && !connected && byDay !== null && byDay.size === 0;
  const summary = unused ? "Bürste noch nicht verbunden" : brushingSummary(sessions, perDay, shown === today);

  return (
    <PressableScale
      accessibilityHint="Öffnet die Zähne"
      accessibilityLabel={`Zähne, ${summary}`}
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-md border border-line bg-surface px-4 py-3.5"
      onPress={onOpen}
    >
      <IconTile icon={ToothIcon} size={36} tone="teal" />
      <View className="min-w-0 flex-1">
        <Text variant="h6">Zähne</Text>
        <Text numberOfLines={1} tabular tone="muted" variant="bodyS">
          {summary}
        </Text>
      </View>
      {unused ? null : <BrushingDots done={Math.min(sessions.length, perDay)} size="md" total={perDay} />}
      <ChevronRight color={tokens.inkMuted} size={20} />
    </PressableScale>
  );
}
