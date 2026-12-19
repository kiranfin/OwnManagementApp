import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { NutritionDay } from "../../types";
import { formatKcal, formatNumber, share } from "../../utils/nutrition";
import { AnimatedFill } from "../ui/AnimatedFill";
import { CountUpText } from "../ui/CountUpText";
import { Footprints } from "../ui/icons";
import { Text } from "../ui/Text";
import { CalorieRing } from "./CalorieRing";

type MacroBarProps = { color: string; goal: number; label: string; value: number };

function MacroBar({ color, goal, label, value }: MacroBarProps) {

  return (
    <View className="min-w-0 flex-1 gap-1.5">
      <Text numberOfLines={1} tone="muted" variant="caption">
        {label}
      </Text>
      <View className="h-1.5 rounded-full bg-surface-sunken">
        <AnimatedFill className="rounded-full" style={{ backgroundColor: color }} value={share(value, goal)} />
      </View>
      <CountUpText format={(shown) => `${formatNumber(shown)} / ${formatNumber(goal)} g`} value={value} variant="bodyS" />
    </View>
  );
}

const kcalText = (value: number) => `${formatKcal(value)} kcal`;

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
            <CountUpText format={kcalText} value={goal.kcal} variant="h6" />
          </View>
          <View>
            <Text tone="muted" variant="caption">
              Gegessen
            </Text>
            <CountUpText format={kcalText} value={totals.kcal} variant="h6" />
          </View>
          {showActivity ? (
            <View>
              <View className="flex-row items-center gap-1">
                <Footprints color={tokens.inkMuted} size={13} />
                <Text numberOfLines={1} tone="muted" variant="caption">
                  Aktivität
                </Text>
              </View>
              <CountUpText format={(shown) => `+${kcalText(shown)}`} tone="success" value={activity.activeKcal} variant="h6" />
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
