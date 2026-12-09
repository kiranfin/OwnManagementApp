import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { NutritionDay } from "../../types";
import { formatKcal, formatNumber, share } from "../../utils/nutrition";
import { Footprints } from "../ui/icons";
import { Text } from "../ui/Text";
import { CalorieRing } from "./CalorieRing";

type MacroBarProps = { color: string; goal: number; label: string; value: number };

function MacroBar({ color, goal, label, value }: MacroBarProps) {
  const percent = Math.min(1, share(value, goal)) * 100;

  return (
    <View className="min-w-0 flex-1 gap-1.5">
      <Text numberOfLines={1} tone="muted" variant="caption">
        {label}
      </Text>
      <View className="h-1.5 rounded-full bg-surface-sunken">
        <View className="h-1.5 rounded-full" style={{ backgroundColor: color, width: `${percent}%` }} />
      </View>
      <Text tabular variant="bodyS">{`${formatNumber(value)} / ${formatNumber(goal)} g`}</Text>
    </View>
  );
}

/** Ring with goal, eaten and activity, and the three macro bars. Board "Tagebuch". */
export function CalorieSummary({ day }: { day: NutritionDay }) {
  const tokens = useTokens();
  const { activity, budget, goal, totals } = day;
  const showActivity = goal.addActivityKcal && activity !== null && activity.activeKcal > 0;

  return (
    <View accessibilityLabel="Kalorien" className="gap-4 rounded-md border border-line bg-surface p-4">
      <View className="flex-row items-center gap-[18px]">
        <CalorieRing budget={budget} eaten={totals.kcal} />
        <View className="min-w-0 flex-1 gap-2.5">
          <View>
            <Text tone="muted" variant="caption">
              Ziel
            </Text>
            <Text tabular variant="h6">{`${formatKcal(goal.kcal)} kcal`}</Text>
          </View>
          <View>
            <Text tone="muted" variant="caption">
              Gegessen
            </Text>
            <Text tabular variant="h6">{`${formatKcal(totals.kcal)} kcal`}</Text>
          </View>
          {showActivity ? (
            <View>
              <View className="flex-row items-center gap-1">
                <Footprints color={tokens.inkMuted} size={13} />
                <Text numberOfLines={1} tone="muted" variant="caption">{`Aktivität, ${formatNumber(activity.steps)} Schritte`}</Text>
              </View>
              <Text tabular tone="success" variant="h6">{`+${formatKcal(activity.activeKcal)} kcal`}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <View className="flex-row gap-3 border-t border-line pt-3.5">
        <MacroBar color={tokens.tagBlueText} goal={goal.protein} label="Eiweiß" value={totals.protein} />
        <MacroBar color={tokens.tagAmberText} goal={goal.carbs} label="Kohlenhydrate" value={totals.carbs} />
        <MacroBar color={tokens.tagPlumText} goal={goal.fat} label="Fett" value={totals.fat} />
      </View>
    </View>
  );
}
