import { View } from "react-native";
import { useBrushingGoal, useBrushingHistory } from "../../hooks/useBrushing";
import { useBrushStore } from "../../store/brush.store";
import { brushingToday, countOn, hasRecentBrushing } from "../../utils/brushing";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { Text } from "../ui/Text";
import { ToothIcon } from "../ui/ToothIcon";
import { BrushingDots } from "./BrushingDots";
import { brushingTileText } from "./brushingText";

const TONE = "teal";

/**
 * Heute widget "Zähne": today's brushings against the goal. A half tile that grows to the full width without a
 * neighbour. Hidden for people who neither connected a brush nor brushed lately, so nobody gets a tile to ignore.
 */
export function TodayBrushingWidget({ onOpen }: { onOpen: () => void }) {
  const connected = useBrushStore((state) => state.status !== null);
  const { perDay } = useBrushingGoal();
  const today = brushingToday();
  const { byDay, query } = useBrushingHistory(today);

  if (!byDay || !(connected || hasRecentBrushing(query.data ?? [], today))) return null;

  const { detail, headline } = brushingTileText(byDay, today, perDay);

  return (
    <TodayWidget accessibilityLabel={`Zähne, ${headline} geputzt, ${detail}`} onPress={onOpen} size="half" tone={TONE}>
      <TodayWidgetHeader icon={ToothIcon} right={<BrushingDots done={Math.min(countOn(byDay, today), perDay)} size="sm" total={perDay} />} title="Zähne" tone={TONE} />
      <View>
        <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant="h2">
          {headline}
        </Text>
        <Text className={todayWidgetText[TONE]} numberOfLines={2} tabular variant="bodyS">
          {detail}
        </Text>
      </View>
    </TodayWidget>
  );
}
