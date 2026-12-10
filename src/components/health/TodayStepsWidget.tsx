import { View } from "react-native";
import { useNutritionDay } from "../../hooks/useNutritionDay";
import { useStepsConnected } from "../../hooks/useSteps";
import { useTokens } from "../../theme/useTokens";
import { todayDay } from "../../utils/nutritionDay";
import { formatKm, formatSteps, stepPercent, stepShare, stepsKm } from "../../utils/steps";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { Footprints } from "../ui/icons";
import { ProgressRing } from "../ui/ProgressRing";
import { Text } from "../ui/Text";

const TONE = "green";
const RING_SIZE = 64;
const RING_STROKE = 7;

/**
 * Heute widget "Schritte": ring with the percentage, today's steps, goal and km. Hidden until steps are switched on
 * (Health Connect, Android only) and while the day loads, so users without steps see no empty tile.
 */
export function TodayStepsWidget({ onOpen }: { onOpen: () => void }) {
  const tokens = useTokens();
  const connected = useStepsConnected();
  const day = useNutritionDay(todayDay()).data;

  if (!connected || !day) return null;
  const steps = day.activity?.steps ?? 0;
  const goal = day.goal.steps;
  const reached = steps >= goal;

  return (
    <TodayWidget accessibilityLabel={`Schritte, ${formatSteps(steps)} von ${formatSteps(goal)}`} onPress={onOpen} tone={TONE}>
      <TodayWidgetHeader
        icon={Footprints}
        right={reached ? <Text className={todayWidgetText[TONE]} variant="labelS">Ziel erreicht</Text> : undefined}
        title="Schritte"
        tone={TONE}
      />
      <View className="flex-row items-center gap-4">
        <ProgressRing color={tokens.tagGreenText} size={RING_SIZE} stroke={RING_STROKE} trackColor={tokens.surface} value={stepShare(steps, goal)}>
          <Text className={todayWidgetText[TONE]} tabular variant="caption">{`${stepPercent(steps, goal)} %`}</Text>
        </ProgressRing>
        <View className="min-w-0 flex-1">
          <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant="h2">
            {formatSteps(steps)}
          </Text>
          <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant="bodyS">
            {`von ${formatSteps(goal)}, etwa ${formatKm(stepsKm(steps, day.goal.stepLengthCm))}`}
          </Text>
        </View>
      </View>
    </TodayWidget>
  );
}
