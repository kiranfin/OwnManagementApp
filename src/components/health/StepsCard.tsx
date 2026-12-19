import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { NutritionDay } from "../../types";
import { formatKcal } from "../../utils/nutrition";
import { formatKm, formatSteps, stepPercent, stepRest, stepShare, stepsKm } from "../../utils/steps";
import { ChevronRight, Footprints } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { PressableScale } from "../ui/PressableScale";

type StepsCardProps = { connected: boolean; day: NutritionDay; onConnect: () => void; onOpen: () => void };

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-0 flex-1">
      <Text numberOfLines={1} tone="muted" variant="caption">
        {label}
      </Text>
      <Text numberOfLines={1} tabular variant="h6">
        {value}
      </Text>
    </View>
  );
}

function ConnectCard({ onConnect }: { onConnect: () => void }) {
  return (
    <View accessibilityLabel="Schritte" className="gap-3 rounded-md border border-line bg-surface px-4 pb-4 pt-3.5">
      <View className="flex-row items-center gap-3">
        <IconTile icon={Footprints} size={36} tone="green" />
        <View className="flex-1">
          <Text variant="h6">Schritte</Text>
          <Text tone="muted" variant="bodyS">Noch nicht verbunden</Text>
        </View>
      </View>
      <Text tone="soft" variant="bodyS">Verbinde Health Connect, dann siehst du hier, wie viel du heute gegangen bist. Gelesen wird nur, nichts geschrieben.</Text>
      <Pressable accessibilityRole="button" className="h-11 items-center justify-center rounded-sm bg-tag-green active:opacity-70" onPress={onConnect}>
        <Text className="text-tag-green-text" variant="labelS">Mit Health Connect verbinden</Text>
      </Pressable>
    </View>
  );
}

/** Steps of the day under the calorie ring: number, bar, km, active kcal and the rest to the goal. Board "Tagebuch". */
export function StepsCard({ connected, day, onConnect, onOpen }: StepsCardProps) {
  const tokens = useTokens();
  if (!connected) return <ConnectCard onConnect={onConnect} />;

  const steps = day.activity?.steps ?? 0;
  const goal = day.goal.steps;
  const reached = steps >= goal;
  const rest = stepRest(steps, goal);

  return (
    <PressableScale
      accessibilityHint="Öffnet die Schritte"
      accessibilityLabel={`Schritte, ${formatSteps(steps)} von ${formatSteps(goal)}`}
      accessibilityRole="button"
      className="gap-3 rounded-md border border-line bg-surface px-4 pb-4 pt-3.5"
      onPress={onOpen}
    >
      <View className="flex-row items-center gap-3">
        <IconTile icon={Footprints} size={36} tone="green" />
        <Text className="flex-1" variant="h6">Schritte</Text>
        <View className="rounded-full bg-tag-green px-2.5 py-0.5">
          <Text className="text-tag-green-text" tabular variant="caption">
            {reached ? "Ziel erreicht" : `${stepPercent(steps, goal)} %`}
          </Text>
        </View>
        <ChevronRight color={tokens.inkMuted} size={20} />
      </View>
      <View className="flex-row items-baseline gap-2">
        <Text tabular variant="h1">
          {formatSteps(steps)}
        </Text>
        <Text tabular tone="muted" variant="body">{`von ${formatSteps(goal)}`}</Text>
      </View>
      <View className="h-2.5 overflow-hidden rounded-full bg-surface-sunken">
        <View className="h-full rounded-full bg-tag-green-text" style={{ width: `${stepShare(steps, goal) * 100}%` }} />
      </View>
      <View className="flex-row gap-3 border-t border-line pt-3">
        <Stat label="Strecke" value={formatKm(stepsKm(steps, day.goal.stepLengthCm))} />
        <Stat label="Aktiv" value={`${formatKcal(day.activity?.activeKcal ?? 0)} kcal`} />
        <Stat label={rest.label} value={rest.value} />
      </View>
    </PressableScale>
  );
}
