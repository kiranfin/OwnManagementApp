import { useMemo, useState } from "react";
import { View } from "react-native";
import { KcalBarChart } from "../../components/health/KcalBarChart";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useNutritionStats } from "../../hooks/useNutritionStats";
import { useHealthNavigation } from "../../navigation/healthRoutes";
import { formatKcal, formatLiters, formatNumber, macroEnergySplit } from "../../utils/nutrition";
import { shiftDay, todayDay } from "../../utils/nutritionDay";

type Range = "week" | "month";

const RANGES: { label: string; value: Range }[] = [
  { label: "Woche", value: "week" },
  { label: "Monat", value: "month" }
];
const RANGE_DAYS: Record<Range, number> = { month: 30, week: 7 };

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <Card className="min-w-[44%] flex-1 gap-0.5">
      <Text tabular variant="h4">
        {value}
      </Text>
      <Text tone="muted" variant="bodyS">
        {label}
      </Text>
    </Card>
  );
}

function MacroRow({ label, percent, toneClass }: { label: string; percent: number; toneClass: string }) {
  return (
    <View className="gap-1.5">
      <View className="flex-row justify-between">
        <Text variant="body">{label}</Text>
        <Text tabular tone="soft" variant="body">{`${percent} %`}</Text>
      </View>
      <View className="h-2 rounded-full bg-surface-sunken">
        <View className={`h-2 rounded-full ${toneClass}`} style={{ width: `${percent}%` }} />
      </View>
    </View>
  );
}

/** Verlauf: kcal per day as bars with the goal line, the averages, days in goal, the streak and the macro split. */
export function NutritionHistoryScreen() {
  const navigation = useHealthNavigation();
  const [range, setRange] = useState<Range>("week");
  const today = todayDay();
  const from = shiftDay(today, -(RANGE_DAYS[range] - 1));
  const query = useNutritionStats(from, today);
  const stats = query.data;
  const split = useMemo(() => (stats ? macroEnergySplit(stats.averages) : null), [stats]);
  const goal = stats?.days[stats.days.length - 1]?.goal ?? 0;

  return (
    <Screen onRefresh={() => query.refetch()}>
      <ScreenHeader onBack={() => navigation.goBack()} subtitle={range === "week" ? "Letzte 7 Tage" : "Letzte 30 Tage"} title="Verlauf" />
      <Segmented onChange={setRange} options={RANGES} value={range} />
      {query.isLoading ? <SkeletonRows count={4} /> : null}
      {query.isError ? <StateView actionLabel="Erneut versuchen" message={query.error.message} onAction={() => query.refetch()} title="Verlauf konnte nicht geladen werden" type="error" /> : null}
      {stats && split ? (
        stats.averages.daysLogged === 0 ? (
          <StateView message="Sobald du etwas einträgst, siehst du hier deinen Verlauf." title="Noch keine Einträge" />
        ) : (
          <>
            <Card>
              <KcalBarChart days={stats.days} goal={goal} />
            </Card>
            <View className="flex-row flex-wrap gap-3">
              <Tile label="Ø Kalorien pro Tag" value={`${formatKcal(stats.averages.kcal)} kcal`} />
              <Tile label="Tage im Ziel" value={`${stats.averages.daysInGoal} von ${stats.averages.daysLogged}`} />
              <Tile label="Tage in Folge im Ziel" value={formatNumber(stats.streak)} />
              <Tile label="Ø Wasser pro Tag" value={formatLiters(stats.averages.waterMl)} />
            </View>
            <SectionTitle>Verteilung der Energie</SectionTitle>
            <Card>
              <MacroRow label="Eiweiß" percent={split.protein} toneClass="bg-tag-blue-text" />
              <MacroRow label="Kohlenhydrate" percent={split.carbs} toneClass="bg-tag-amber-text" />
              <MacroRow label="Fett" percent={split.fat} toneClass="bg-tag-plum-text" />
            </Card>
          </>
        )
      ) : null}
    </Screen>
  );
}
