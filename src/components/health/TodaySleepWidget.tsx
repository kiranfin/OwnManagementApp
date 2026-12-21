import { Platform, View } from "react-native";
import { useSleepNights, useSleepSettings } from "../../hooks/useSleep";
import { useSleepStore } from "../../store/sleep.store";
import { todayDay } from "../../utils/nutritionDay";
import { formatDuration, goalGapLabel, isoToClock } from "../../utils/sleep";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { Moon } from "../ui/icons";
import { Text } from "../ui/Text";

const TONE = "night";

/**
 * Heute widget "Schlaf": last night's duration against the goal. A half tile that grows to the full width without a
 * neighbour. Hidden before the first start and while the night of today is not known, so nobody sees an empty tile.
 */
export function TodaySleepWidget({ onOpen }: { onOpen: () => void }) {
  const setupDone = useSleepStore((state) => state.setupDone);
  const { goalMin } = useSleepSettings();
  const today = todayDay();
  const night = useSleepNights(today, today, setupDone && Platform.OS === "android").data?.find((entry) => entry.day === today && !entry.ignored);

  if (!setupDone || !night) return null;

  return (
    <TodayWidget accessibilityLabel={`Schlaf, ${formatDuration(night.asleepMin)}`} onPress={onOpen} size="half" tone={TONE}>
      <TodayWidgetHeader icon={Moon} title="Schlaf" tone={TONE} />
      <View>
        <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant="h2">
          {formatDuration(night.asleepMin)}
        </Text>
        <Text className={todayWidgetText[TONE]} numberOfLines={2} tabular variant="bodyS">
          {`${goalGapLabel(night.asleepMin, goalMin)}, ${isoToClock(night.bedAt)} bis ${isoToClock(night.wakeAt)}`}
        </Text>
      </View>
    </TodayWidget>
  );
}
