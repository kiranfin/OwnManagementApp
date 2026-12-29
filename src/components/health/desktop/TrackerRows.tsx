import { View } from "react-native";
import { useSleepNights, useSleepSettings } from "../../../hooks/useSleep";
import { NutritionDay } from "../../../types";
import { formatDuration, goalGapLabel, isoToClock } from "../../../utils/sleep";
import { formatKm, formatSteps, stepShare, stepsKm } from "../../../utils/steps";
import { Footprints, Moon } from "../../ui/icons";
import { IconTile } from "../../ui/ListGroup";
import { Text } from "../../ui/Text";

/** Steps as the phone sent them. The window has no Health Connect, so there is nothing to connect or to open here. */
export function StepsSummary({ day }: { day: NutritionDay }) {
  const steps = day.activity?.steps ?? null;
  const goal = day.goal.steps;

  return (
    <View className="gap-3 rounded-md border border-line bg-surface px-4 py-3.5">
      <View className="flex-row items-center gap-3">
        <IconTile icon={Footprints} size={36} tone="green" />
        <View className="min-w-0 flex-1">
          <Text variant="h6">Schritte</Text>
          <Text numberOfLines={1} tabular tone="muted" variant="bodyS">
            {steps === null ? "Vom Handy kam noch nichts" : `von ${formatSteps(goal)}, ${formatKm(stepsKm(steps, day.goal.stepLengthCm))}`}
          </Text>
        </View>
        {steps === null ? null : (
          <Text tabular variant="h5">
            {formatSteps(steps)}
          </Text>
        )}
      </View>
      <View className="h-1.5 overflow-hidden rounded-full bg-surface-sunken">
        <View className="h-full rounded-full bg-tag-green-text" style={{ width: `${stepShare(steps ?? 0, goal) * 100}%` }} />
      </View>
    </View>
  );
}

/** The night of the shown day as the phone stored it. */
export function SleepSummary({ day }: { day: string }) {
  const { goalMin } = useSleepSettings();
  const night = useSleepNights(day, day).data?.find((entry) => entry.day === day && !entry.ignored);

  return (
    <View className="flex-row items-center gap-3 rounded-md border border-line bg-surface px-4 py-3.5">
      <IconTile icon={Moon} size={36} tone="night" />
      <View className="min-w-0 flex-1">
        <Text variant="h6">Schlaf</Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {night ? `${goalGapLabel(night.asleepMin, goalMin)}, ${isoToClock(night.bedAt)} bis ${isoToClock(night.wakeAt)}` : "Keine Nacht vom Handy"}
        </Text>
      </View>
      {night ? (
        <Text tabular variant="h5">
          {formatDuration(night.asleepMin)}
        </Text>
      ) : null}
    </View>
  );
}
