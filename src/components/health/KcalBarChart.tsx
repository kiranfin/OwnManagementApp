import { useState } from "react";
import { LayoutChangeEvent, View } from "react-native";
import Svg, { Line, Rect } from "react-native-svg";
import { useTokens } from "../../theme/useTokens";
import { NutritionStatsDay } from "../../types";
import { scaleBars } from "../../utils/chartGeometry";
import { dayDot } from "../../utils/nutritionDay";
import { formatKcal } from "../../utils/nutrition";
import { parseIsoDate } from "../../utils/todoDates";
import { Text } from "../ui/Text";

const CHART_HEIGHT = 140;
const BAR_GAP = 4;
const MAX_LABELS = 7;
const GOAL_DASH = "4 4";

/** Bars of the kcal per day with a dashed goal line. In goal green, over the goal red, otherwise neutral. */
export function KcalBarChart({ days, goal }: { days: NutritionStatsDay[]; goal: number }) {
  const tokens = useTokens();
  const [width, setWidth] = useState(0);
  const { bars, goalY } = scaleBars(days.map((day) => day.kcal), goal, CHART_HEIGHT);
  const barWidth = days.length > 0 ? Math.max(2, (width - BAR_GAP * (days.length - 1)) / days.length) : 0;
  const labelEvery = Math.ceil(days.length / MAX_LABELS);
  const colors = { none: tokens.lineStrong, ok: tokens.success, over: tokens.danger };

  return (
    <View accessibilityLabel={`Kalorien pro Tag, Ziel ${formatKcal(goal)} kcal`} accessibilityRole="image" className="gap-2" onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
      <Svg height={CHART_HEIGHT} width={width}>
        {bars.map((bar, index) => (
          <Rect fill={colors[dayDot(days[index])]} height={bar.height} key={days[index].day} rx={3} width={barWidth} x={index * (barWidth + BAR_GAP)} y={CHART_HEIGHT - bar.height} />
        ))}
        <Line stroke={tokens.inkMuted} strokeDasharray={GOAL_DASH} strokeWidth={1} x1={0} x2={width} y1={goalY} y2={goalY} />
      </Svg>
      <View className="flex-row" style={{ gap: BAR_GAP }}>
        {days.map((day, index) => (
          <View className="items-center" key={day.day} style={{ width: barWidth }}>
            {index % labelEvery === 0 ? (
              <Text numberOfLines={1} tone="muted" variant="caption">
                {String(parseIsoDate(day.day)?.getDate() ?? "")}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}
