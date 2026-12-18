import { Pressable, View } from "react-native";
import { useNutritionActions } from "../../hooks/useNutritionActions";
import { useNutritionDay, useWaterGoal } from "../../hooks/useNutritionDay";
import { useTokens } from "../../theme/useTokens";
import { formatKcal, formatLiters, GLASS_ML, missingMeal, MEAL_META, share } from "../../utils/nutrition";
import { todayDay } from "../../utils/nutritionDay";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { Flame, Plus } from "../ui/icons";
import { Text } from "../ui/Text";

const TONE = "red";

/**
 * Heute widget "Ein Widget": remaining kcal with a bar, and water with a quick "+ 250 ml". Nothing is shown while the
 * day is loading, and until the first entry or a saved profile, so a user who does not use Health sees no empty tile.
 */
export function TodayHealthWidget({ onOpen }: { onOpen: () => void }) {
  const tokens = useTokens();
  const today = todayDay();
  const query = useNutritionDay(today);
  const day = query.data;
  const goalMl = useWaterGoal(today, day?.goal.waterMl, day?.goal.hotDayBonus);
  const { addWater } = useNutritionActions();

  if (!day) return null;
  const unused = !day.profileSaved && day.totals.kcal === 0 && day.water.totalMl === 0;
  if (unused) return null;

  const remaining = day.budget - day.totals.kcal;
  const over = remaining < 0;
  const waterGoal = goalMl ?? day.goal.waterMl;
  const missing = missingMeal(day);
  const summary = over ? `${formatKcal(-remaining)} kcal drüber` : `Noch ${formatKcal(remaining)} kcal`;

  return (
    <TodayWidget className="gap-3" tone={TONE}>
      <Pressable accessibilityLabel={`Health, ${summary}`} accessibilityRole="button" className="gap-2.5 active:opacity-70" onPress={onOpen}>
        <TodayWidgetHeader icon={Flame} right={missing ? <Text className={todayWidgetText[TONE]} variant="bodyS">{`${MEAL_META[missing].label} fehlt`}</Text> : undefined} title="Health" tone={TONE} />
        <Text className={todayWidgetText[TONE]} tabular variant="h2">
          {summary}
        </Text>
        <View className="h-2 overflow-hidden rounded-full bg-surface">
          <View className={`h-full rounded-full ${over ? "bg-danger" : "bg-tag-red-text"}`} style={{ width: `${Math.min(1, share(day.totals.kcal, day.budget)) * 100}%` }} />
        </View>
        <Text className={todayWidgetText[TONE]} tabular variant="bodyS">{`${formatKcal(day.totals.kcal)} von ${formatKcal(day.budget)} kcal`}</Text>
      </Pressable>
      <View className="flex-row items-center gap-3 rounded-md bg-surface p-3">
        <View className="min-w-0 flex-1">
          <Text tone="muted" variant="caption">Wasser</Text>
          <Text tabular variant="labelS">{`${formatLiters(day.water.totalMl)} von ${formatLiters(waterGoal)}`}</Text>
        </View>
        <Pressable accessibilityLabel={`${GLASS_ML} ml Wasser eintragen`} accessibilityRole="button" className="h-11 flex-row items-center gap-1.5 rounded-full bg-tag-blue px-4 active:opacity-70" onPress={() => void addWater(today, GLASS_ML)}>
          <Plus color={tokens.tagBlueText} size={16} />
          <Text className="text-tag-blue-text" variant="labelS">{`${GLASS_ML} ml`}</Text>
        </Pressable>
      </View>
    </TodayWidget>
  );
}
