import { View } from "react-native";
import { useTokens } from "../../../theme/useTokens";
import { weekAverage } from "../../../utils/healthWeek";
import { weekdayShort } from "../../../utils/steps";
import { Text } from "../../ui/Text";
import { useHealthWeek } from "./useHealthWeek";

const BARS_HEIGHT = 112;
const MIN_BAR = 6;
const GRID = { display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" } as const;

type Chart = ReturnType<typeof useHealthWeek>["charts"][number];

function WeekChart({ chart, color }: { chart: Chart; color: string }) {
  const average = weekAverage(chart.bars, chart.skip);

  return (
    <View className="gap-1 rounded-md border border-line p-4">
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="h6">{chart.name}</Text>
        <Text tone="muted" variant="labelS">
          {chart.goal}
        </Text>
      </View>
      <Text tabular variant="h2">
        {average === null ? "Keine Daten" : chart.format(Math.round(average))}
      </Text>
      <Text tone="muted" variant="bodyS">
        {chart.skip ? "Schnitt der letzten ganzen Tage" : "Schnitt der letzten Nächte"}
      </Text>
      <View className="flex-row items-end gap-2.5 pt-3">
        {chart.bars.map((bar) => (
          <View accessibilityLabel={`${weekdayShort(bar.day)}: ${bar.value === null ? "keine Daten" : chart.format(bar.value)}`} accessibilityRole="image" className="flex-1 items-center justify-end gap-1.5" key={bar.day}>
            <View className="w-full max-w-11 rounded-xs" style={{ backgroundColor: color, height: Math.max(MIN_BAR, bar.share * BARS_HEIGHT), opacity: bar.reached ? 1 : 0.45 }} />
            <Text tone="muted" variant="caption">
              {weekdayShort(bar.day)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** The four charts of the last week, reached days in full color. */
export function WeekCharts({ charts }: { charts: ReturnType<typeof useHealthWeek>["charts"] }) {
  const tokens = useTokens();
  const colors = { kcal: tokens.tagRedText, sleep: tokens.tagNightText, steps: tokens.tagGreenText, water: tokens.tagBlueText };

  return (
    <div style={GRID}>
      {charts.map((chart) => (
        <WeekChart chart={chart} color={colors[chart.key]} key={chart.key} />
      ))}
    </div>
  );
}
