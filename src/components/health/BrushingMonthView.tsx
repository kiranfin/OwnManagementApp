import { Pressable, View } from "react-native";
import { brushingStreak, countOn, formatDayCount, longestStreak, sessionsByDay } from "../../utils/brushing";
import { monthCells, weekdayShort } from "../../utils/steps";
import { parseIsoDate } from "../../utils/todoDates";
import { Text } from "../ui/Text";

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

type BrushingMonthViewProps = {
  byDay: ReturnType<typeof sessionsByDay>;
  day: string;
  onOpenDay: (day: string) => void;
  perDay: number;
  today: string;
};

function cellClasses(count: number, perDay: number, future: boolean) {
  if (count >= perDay) return { box: "bg-tag-teal-text", text: "text-surface" };
  if (count > 0) return { box: "border border-tag-teal-text bg-tag-teal", text: "text-tag-teal-text" };
  return { box: "", text: future ? "text-ink-faint" : "text-ink" };
}

function DayCell({ byDay, cell, day, onOpenDay, perDay, today }: BrushingMonthViewProps & { cell: string | null }) {
  if (!cell) return <View className="h-12 flex-1" />;
  const count = countOn(byDay, cell);
  const look = cellClasses(count, perDay, cell > today);

  return (
    <Pressable
      accessibilityLabel={`${weekdayShort(cell)} ${Number(cell.slice(8))}., ${count} mal geputzt`}
      accessibilityRole="button"
      className="h-12 flex-1 items-center justify-center"
      disabled={cell > today}
      onPress={() => onOpenDay(cell)}
    >
      <View className={`size-9 items-center justify-center rounded-full ${cell === day ? "border-2 border-tag-teal-text" : ""}`}>
        <View className={`size-8 items-center justify-center rounded-full ${look.box}`}>
          <Text className={look.text} tabular variant="labelS">
            {String(Number(cell.slice(8)))}
          </Text>
        </View>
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

/** Monat: calendar of the days by how often something was brushed, with the numbers of the month and the streaks. */
export function BrushingMonthView(props: BrushingMonthViewProps) {
  const { byDay, day, perDay, today } = props;
  const cells = monthCells(day);
  const shown = cells.filter((cell): cell is string => cell !== null && cell <= today);
  const month = parseIsoDate(day)?.toLocaleDateString("de-DE", { month: "long", year: "numeric" }) ?? "";
  const rows = Array.from({ length: cells.length / WEEKDAYS.length }, (_, index) => cells.slice(index * WEEKDAYS.length, (index + 1) * WEEKDAYS.length));
  const count = shown.reduce((sum, cell) => sum + countOn(byDay, cell), 0);
  const full = shown.filter((cell) => countOn(byDay, cell) >= perDay).length;

  return (
    <View className="gap-4">
      <View className="gap-2 rounded-md border border-line bg-surface px-3 pb-3 pt-3.5">
        <Text className="px-1" variant="h6">
          {month}
        </Text>
        <View className="flex-row">
          {WEEKDAYS.map((weekday) => (
            <Text className="flex-1 text-center" key={weekday} tone="muted" variant="caption">
              {weekday}
            </Text>
          ))}
        </View>
        {rows.map((row) => (
          <View className="flex-row" key={row.find(Boolean) ?? "empty"}>
            {row.map((cell, index) => (
              <DayCell {...props} cell={cell} key={cell ?? `empty-${index}`} />
            ))}
          </View>
        ))}
        <View className="flex-row gap-4 px-1 pt-1">
          <Legend className="bg-tag-teal-text" label={`${perDay} mal`} />
          {perDay > 1 ? <Legend className="border border-tag-teal-text bg-tag-teal" label="weniger" /> : null}
        </View>
      </View>
      <View className="flex-row flex-wrap gap-y-3.5 rounded-md border border-line bg-surface px-4 py-3.5">
        <MonthStat label="Geputzt" value={`${count} mal`} />
        <MonthStat label={`Tage mit ${perDay} mal`} value={`${full} von ${shown.length}`} />
        <MonthStat label="Jetzt in Folge" value={formatDayCount(brushingStreak(byDay, perDay, today))} />
        <MonthStat label="Längste Folge" value={formatDayCount(longestStreak(byDay, perDay, shown))} />
      </View>
    </View>
  );
}
