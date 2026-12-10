import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { formatDayTitle } from "../../utils/nutritionDay";
import { averageSteps, formatKm, formatSteps, lastDays, stepsKm, weekdayLong, weekdayShort } from "../../utils/steps";
import { Check } from "../ui/icons";
import { Text } from "../ui/Text";
import { StepsBarChart } from "./StepsBarChart";
import { StepsStat } from "./StepsDayView";
import { StepsOverview } from "./stepsOverview";

const CHART_HEIGHT = 168;

/** Woche: the seven days up to the shown day as bars with the goal line, the totals and one row per day. Board "Schritte". */
export function StepsWeekView({ overview }: { overview: StepsOverview }) {
  const tokens = useTokens();
  const days = lastDays(overview.day);
  const total = days.reduce((sum, day) => sum + (overview.byDay.get(day) ?? 0), 0);
  const reached = days.filter((day) => (overview.byDay.get(day) ?? 0) >= overview.goal).length;

  return (
    <View className="gap-4">
      <View className="gap-2.5 rounded-md border border-line bg-surface px-4 py-3.5">
        <View className="flex-row items-baseline justify-between">
          <Text variant="h6">{`${formatDayTitle(days[0])} bis ${formatDayTitle(overview.day)}`}</Text>
          <Text tabular tone="muted" variant="bodyS">{`Ziel ${formatSteps(overview.goal)}`}</Text>
        </View>
        <StepsBarChart
          bars={days.map((day) => ({ current: day === overview.day, key: day, label: weekdayShort(day), steps: overview.byDay.get(day) ?? 0 }))}
          goal={overview.goal}
          height={CHART_HEIGHT}
        />
        <View className="flex-row gap-3 border-t border-line pt-3">
          <StepsStat label="Schnitt" value={formatSteps(averageSteps(overview.byDay, days))} />
          <StepsStat label="Gesamt" value={formatSteps(total)} />
          <StepsStat label="Ziel erreicht" value={`${reached} von ${days.length}`} />
        </View>
      </View>
      <View className="overflow-hidden rounded-md border border-line bg-surface">
        {[...days].reverse().map((day, index) => {
          const steps = overview.byDay.get(day) ?? 0;
          const done = steps >= overview.goal;
          return (
            <View
              accessibilityLabel={`${weekdayLong(day, overview.today)}, ${formatSteps(steps)} Schritte${done ? ", Ziel erreicht" : ""}`}
              className={`min-h-[52px] flex-row items-center gap-3 px-4 ${index < days.length - 1 ? "border-b border-line" : ""}`}
              key={day}
            >
              <Text className="w-28" variant="labelS">
                {weekdayLong(day, overview.today)}
              </Text>
              <Text className="flex-1" tabular tone="muted" variant="bodyS">
                {formatKm(stepsKm(steps, overview.stepLengthCm))}
              </Text>
              <Text tabular variant="labelS">
                {formatSteps(steps)}
              </Text>
              <View className={`size-6 items-center justify-center rounded-full ${done ? "bg-tag-green" : ""}`}>
                {done ? <Check color={tokens.tagGreenText} size={14} strokeWidth={3} /> : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
