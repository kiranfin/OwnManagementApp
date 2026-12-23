import { Pressable, View } from "react-native";
import { averageAsleep, formatDuration, sleepDebt, SleepTone, sleepTone } from "../../utils/sleep";
import { monthCells, weekdayShort } from "../../utils/steps";
import { parseIsoDate } from "../../utils/todoDates";
import { Text } from "../ui/Text";
import { SleepOverview } from "./sleepOverview";

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const FILL: Record<SleepTone, { box: string; text: string }> = {
  fair: { box: "bg-tag-amber", text: "text-tag-amber-text" },
  good: { box: "bg-tag-night-text", text: "text-surface" },
  short: { box: "bg-tag-red", text: "text-tag-red-text" }
};

function DayCell({ day, onOpenDay, overview }: { day: string | null; onOpenDay: (day: string) => void; overview: SleepOverview }) {
  if (!day) return <View className="h-12 flex-1" />;
  const night = overview.byDay.get(day);
  const fill = night ? FILL[sleepTone(night.asleepMin, overview.goalMin)] : null;
  const label = `${weekdayShort(day)} ${Number(day.slice(8))}.${night ? `, ${formatDuration(night.asleepMin)} geschlafen` : ""}`;

  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" className="h-12 flex-1 items-center justify-center" onPress={() => onOpenDay(day)}>
      <View className={`size-8 items-center justify-center rounded-full ${fill?.box ?? ""} ${day === overview.day ? "border-2 border-tag-night-text" : ""}`}>
        <Text className={fill?.text ?? (day > overview.today ? "text-ink-faint" : "text-ink")} tabular variant="labelS">
          {String(Number(day.slice(8)))}
        </Text>
      </View>
    </Pressable>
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

/** Monat: calendar of the nights tinted by their length against the goal, with the numbers of the month. */
export function SleepMonthView({ onOpenDay, overview }: { onOpenDay: (day: string) => void; overview: SleepOverview }) {
  const cells = monthCells(overview.day);
  const shown = cells.filter((day): day is string => day !== null && day <= overview.today);
  const withNight = shown.filter((day) => overview.byDay.has(day));
  const best = withNight.reduce<string | null>((top, day) => ((overview.byDay.get(day)?.asleepMin ?? 0) > (overview.byDay.get(top ?? "")?.asleepMin ?? 0) ? day : top), null);
  const average = averageAsleep(overview.byDay, shown);
  const month = parseIsoDate(overview.day)?.toLocaleDateString("de-DE", { month: "long", year: "numeric" }) ?? "";
  const rows = Array.from({ length: cells.length / WEEKDAYS.length }, (_, index) => cells.slice(index * WEEKDAYS.length, (index + 1) * WEEKDAYS.length));

  return (
    <View className="gap-4">
      <View className="gap-2 rounded-md border border-line bg-surface px-3 pb-3 pt-3.5">
        <View className="flex-row items-baseline justify-between px-1">
          <Text variant="h6">{month}</Text>
          <Text tone="muted" variant="bodyS">{`${withNight.length} Nächte erfasst`}</Text>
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
              <DayCell day={day} key={day ?? `empty-${index}`} onOpenDay={onOpenDay} overview={overview} />
            ))}
          </View>
        ))}
        <View className="flex-row gap-4 px-1 pt-1">
          <Legend className="bg-tag-night-text" label="Im Ziel" />
          <Legend className="bg-tag-amber" label="Etwas kurz" />
          <Legend className="bg-tag-red" label="Zu wenig" />
        </View>
      </View>
      <View className="flex-row flex-wrap gap-y-3.5 rounded-md border border-line bg-surface px-4 py-3.5">
        <MonthStat label="Schnitt" value={average === null ? "Keine" : formatDuration(average)} />
        <MonthStat label="Schlafschuld" value={withNight.length === 0 ? "Keine" : formatDuration(sleepDebt(overview.byDay, shown, overview.goalMin))} />
        <MonthStat label={best ? `Längste Nacht, ${weekdayShort(best)} ${Number(best.slice(8))}.` : "Längste Nacht"} value={best ? formatDuration(overview.byDay.get(best)?.asleepMin ?? 0) : "Noch keine"} />
        <MonthStat label="Ziel" value={formatDuration(overview.goalMin)} />
      </View>
    </View>
  );
}
