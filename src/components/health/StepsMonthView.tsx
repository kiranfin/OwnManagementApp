import { View } from "react-native";
import { formatNumber } from "../../utils/nutrition";
import { averageSteps, formatSteps, HALF_GOAL_SHARE, monthCells, stepsKm, weekdayShort } from "../../utils/steps";
import { parseIsoDate } from "../../utils/todoDates";
import { Text } from "../ui/Text";
import { StepsOverview } from "./stepsOverview";

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

type DayCellProps = { day: string | null; overview: StepsOverview };

function DayCell({ day, overview }: DayCellProps) {
  if (!day) return <View className="h-12 flex-1" />;
  const steps = overview.byDay.get(day);
  const future = day > overview.today;
  const reached = steps !== undefined && steps >= overview.goal;
  const half = steps !== undefined && !reached && steps >= overview.goal * HALF_GOAL_SHARE;
  const fill = reached ? "bg-tag-green-text" : half ? "bg-tag-green" : "";
  const text = reached ? "text-surface" : half ? "text-tag-green-text" : future ? "text-ink-faint" : "text-ink";
  const label = `${weekdayShort(day)} ${Number(day.slice(8))}.${steps === undefined ? "" : `, ${formatSteps(steps)} Schritte`}`;

  return (
    <View accessibilityLabel={label} className="h-12 flex-1 items-center justify-center">
      <View className={`size-8 items-center justify-center rounded-full ${fill} ${day === overview.day ? "border-2 border-tag-green-text" : ""}`}>
        <Text className={text} tabular variant="labelS">
          {String(Number(day.slice(8)))}
        </Text>
      </View>
    </View>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={`size-3 rounded-full ${className}`} />
      <Text tone="muted" variant="caption">
        {label}
      </Text>
    </View>
  );
}

/** Monat: calendar with reached days filled and days over half the goal tinted, and the numbers of the month. Board "Schritte". */
export function StepsMonthView({ overview }: { overview: StepsOverview }) {
  const cells = monthCells(overview.day);
  const shown = cells.filter((day): day is string => day !== null && day <= overview.today);
  const best = shown.reduce<{ day: string; steps: number } | null>((top, day) => {
    const steps = overview.byDay.get(day) ?? 0;
    return steps > (top?.steps ?? 0) ? { day, steps } : top;
  }, null);
  const total = shown.reduce((sum, day) => sum + (overview.byDay.get(day) ?? 0), 0);
  const reached = shown.filter((day) => (overview.byDay.get(day) ?? 0) >= overview.goal).length;
  const month = parseIsoDate(overview.day)?.toLocaleDateString("de-DE", { month: "long", year: "numeric" }) ?? "";
  const rows = Array.from({ length: cells.length / WEEKDAYS.length }, (_, index) => cells.slice(index * WEEKDAYS.length, (index + 1) * WEEKDAYS.length));

  return (
    <View className="gap-4">
      <View className="gap-2 rounded-md border border-line bg-surface px-3 pb-3 pt-3.5">
        <View className="flex-row items-baseline justify-between px-1">
          <Text variant="h6">{month}</Text>
          <Text tone="muted" variant="bodyS">{`Ziel an ${reached} von ${shown.length} Tagen`}</Text>
        </View>
        <View className="flex-row">
          {WEEKDAYS.map((weekday) => (
            <Text className="flex-1 text-center" key={weekday} tone="muted" variant="caption">
              {weekday}
            </Text>
          ))}
        </View>
        {rows.map((row) => (
          <View className="flex-row" key={row.find(Boolean) ?? "empty"}>
            {row.map((day, index) => (
              <DayCell day={day} key={day ?? `empty-${index}`} overview={overview} />
            ))}
          </View>
        ))}
        <View className="flex-row gap-4 px-1 pt-1">
          <Legend className="bg-tag-green-text" label="Ziel erreicht" />
          <Legend className="bg-tag-green" label="Über die Hälfte" />
        </View>
      </View>
      <View className="flex-row flex-wrap gap-y-3.5 rounded-md border border-line bg-surface px-4 py-3.5">
        <MonthStat label="Schnitt" value={formatSteps(averageSteps(overview.byDay, shown))} />
        <MonthStat label="Gesamt" value={formatSteps(total)} />
        <MonthStat label={best ? `Bester Tag, ${weekdayShort(best.day)} ${Number(best.day.slice(8))}.` : "Bester Tag"} value={best ? formatSteps(best.steps) : "Noch keiner"} />
        <MonthStat label="Strecke" value={`etwa ${formatNumber(stepsKm(total, overview.stepLengthCm))} km`} />
      </View>
    </View>
  );
}

function MonthStat({ label, value }: { label: string; value: string }) {
  return (
    <View className="w-1/2 pr-2">
      <Text numberOfLines={1} tone="muted" variant="caption">
        {label}
      </Text>
      <Text numberOfLines={1} tabular variant="h6">
        {value}
      </Text>
    </View>
  );
}
