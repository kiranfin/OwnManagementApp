import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { formatKcal } from "../../utils/nutrition";
import { averageSteps, formatKm, formatSteps, lastDays, stepRest, stepShare, stepsKm, stepStreak, weekdayShort } from "../../utils/steps";
import { Check } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { ProgressRing } from "../ui/ProgressRing";
import { Text } from "../ui/Text";
import { HourlyStepsChart } from "./HourlyStepsChart";
import { StepsBarChart } from "./StepsBarChart";
import { StepsOverview } from "./stepsOverview";

const RING_SIZE = 168;
const RING_STROKE = 14;
const WEEK_CHART_HEIGHT = 88;

export function StepsStat({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-0 flex-1 items-center">
      <Text numberOfLines={1} tone="muted" variant="caption">
        {label}
      </Text>
      <Text numberOfLines={1} tabular variant="h6">
        {value}
      </Text>
    </View>
  );
}

function StreakRow({ overview }: { overview: StepsOverview }) {
  const streak = stepStreak(overview.byDay, overview.goal, overview.today);
  const reachedToday = overview.steps >= overview.goal;
  if (streak === 0 && overview.day !== overview.today) return null;

  const title = streak === 0 ? "Heute geht es los" : `${streak} ${streak === 1 ? "Tag" : "Tage"} in Folge geschafft`;
  const rest = overview.goal - overview.steps;
  const subtitle = reachedToday ? "Heute ist schon geschafft." : `Noch ${formatSteps(rest)} heute, dann sind es ${streak + 1}.`;

  return (
    <View className="flex-row items-center gap-3 rounded-md border border-line bg-surface px-3.5 py-3">
      <IconTile icon={Check} size={36} tone="green" />
      <View className="min-w-0 flex-1">
        <Text variant="h6">{title}</Text>
        <Text tone="muted" variant="bodyS">
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

/** Tag: ring with the day's steps, distance, active kcal, the hours, the streak and the last seven days. Board "Schritte". */
export function StepsDayView({ hours, overview }: { hours: number[] | undefined; overview: StepsOverview }) {
  const tokens = useTokens();
  const { goal, steps } = overview;
  const rest = stepRest(steps, goal);
  const week = lastDays(overview.day);

  return (
    <View className="gap-4">
      <View className="items-center gap-4 rounded-md border border-line bg-surface px-4 pb-4 pt-5">
        <ProgressRing
          accessibilityLabel={`${formatSteps(steps)} von ${formatSteps(goal)} Schritten`}
          color={tokens.tagGreenText}
          size={RING_SIZE}
          stroke={RING_STROKE}
          trackColor={tokens.surfaceSunken}
          value={stepShare(steps, goal)}
        >
          <Text tabular variant="h1">
            {formatSteps(steps)}
          </Text>
          <Text tabular tone="muted" variant="labelS">{`von ${formatSteps(goal)}`}</Text>
        </ProgressRing>
        <View className="flex-row gap-3 self-stretch border-t border-line pt-3">
          <StepsStat label="Strecke" value={formatKm(stepsKm(steps, overview.stepLengthCm))} />
          <StepsStat label="Aktiv" value={`${formatKcal(overview.activeKcal)} kcal`} />
          <StepsStat label={rest.label} value={rest.value} />
        </View>
      </View>
      {hours ? <HourlyStepsChart hours={hours} /> : null}
      <StreakRow overview={overview} />
      <View accessibilityLabel="Letzte 7 Tage" className="gap-2 rounded-md border border-line bg-surface px-4 py-3.5">
        <View className="flex-row items-baseline justify-between">
          <Text variant="h6">Letzte 7 Tage</Text>
          <Text tabular tone="muted" variant="bodyS">{`Schnitt ${formatSteps(averageSteps(overview.byDay, week))}`}</Text>
        </View>
        <StepsBarChart
          bars={week.map((day) => ({ current: day === overview.day, key: day, label: weekdayShort(day), steps: overview.byDay.get(day) ?? 0 }))}
          goal={goal}
          height={WEEK_CHART_HEIGHT}
        />
      </View>
    </View>
  );
}
