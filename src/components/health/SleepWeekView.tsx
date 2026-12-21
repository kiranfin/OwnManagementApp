import { Pressable, View } from "react-native";
import { formatDayTitle } from "../../utils/nutritionDay";
import { averageAsleep, bedtimeSpread, formatDuration, isoToClock, regularityLabel, sleepDebt } from "../../utils/sleep";
import { lastDays, weekdayLong, weekdayShort } from "../../utils/steps";
import { Text } from "../ui/Text";
import { SleepOverview } from "./sleepOverview";
import { SleepWeekChart } from "./SleepWeekChart";
import { StepsStat } from "./StepsDayView";

const CHART_HEIGHT = 190;

/** Woche: the seven nights up to the shown day as floating bars, the average, the debt against the goal and one row per night. */
export function SleepWeekView({ onOpenDay, overview }: { onOpenDay: (day: string) => void; overview: SleepOverview }) {
  const days = lastDays(overview.day);
  const nights = days.flatMap((day) => overview.byDay.get(day) ?? []);
  const average = averageAsleep(overview.byDay, days);
  const debt = sleepDebt(overview.byDay, days, overview.goalMin);

  return (
    <View className="gap-4">
      <View className="gap-2.5 rounded-md border border-line bg-surface px-4 py-3.5">
        <View className="flex-row items-baseline justify-between">
          <Text variant="h6">{`${formatDayTitle(days[0])} bis ${formatDayTitle(overview.day)}`}</Text>
          <Text tabular tone="muted" variant="bodyS">{`Ziel ${formatDuration(overview.goalMin)}`}</Text>
        </View>
        <SleepWeekChart
          bars={days.map((day) => ({ current: day === overview.day, key: day, label: weekdayShort(day), night: overview.byDay.get(day) }))}
          goalMin={overview.goalMin}
          height={CHART_HEIGHT}
        />
        <View className="flex-row gap-3 border-t border-line pt-3">
          <StepsStat label="Schnitt" value={average === null ? "Keine" : formatDuration(average)} />
          <StepsStat label="Schlafschuld" value={nights.length === 0 ? "Keine" : formatDuration(debt)} />
          <StepsStat label="Rhythmus" value={regularityLabel(bedtimeSpread(nights)).replace("Noch zu wenige Nächte", "Zu wenig")} />
        </View>
      </View>
      <View className="overflow-hidden rounded-md border border-line bg-surface">
        {[...days].reverse().map((day, index) => {
          const night = overview.byDay.get(day);
          return (
            <Pressable
              accessibilityLabel={`${weekdayLong(day, overview.today)}, ${night ? `${formatDuration(night.asleepMin)} geschlafen` : "keine Nacht"}`}
              accessibilityRole="button"
              className={`min-h-[52px] flex-row items-center gap-3 px-4 active:opacity-70 ${index < days.length - 1 ? "border-b border-line" : ""}`}
              key={day}
              onPress={() => onOpenDay(day)}
            >
              <Text className="w-28" variant="labelS">
                {weekdayLong(day, overview.today)}
              </Text>
              <Text className="flex-1" tabular tone="muted" variant="bodyS">
                {night ? `${isoToClock(night.bedAt)} bis ${isoToClock(night.wakeAt)}` : "Keine Nacht"}
              </Text>
              <Text tabular variant="labelS">
                {night ? formatDuration(night.asleepMin) : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
