import { Pressable, View } from "react-native";
import { BrushingSession } from "../../types";
import { brushingTotals, formatDuration, sessionsByDay } from "../../utils/brushing";
import { formatDayTitle } from "../../utils/nutritionDay";
import { lastDays, weekdayLong, weekdayShort } from "../../utils/steps";
import { formatClock } from "../../utils/todoDates";
import { Text } from "../ui/Text";
import { StepsStat } from "./StepsDayView";

const CHART_HEIGHT = 150;
/** A missed brushing shows as a short dashed block. */
const MISSED_HEIGHT = 28;
/** The chart ends a quarter above the goal, like the bars of a day. */
const CHART_SCALE = 1.25;

type BrushingWeekViewProps = {
  byDay: ReturnType<typeof sessionsByDay>;
  day: string;
  goalSec: number;
  onOpenDay: (day: string) => void;
  perDay: number;
  today: string;
};

function DayBars({ goalSec, missed, sessions }: { goalSec: number; missed: number; sessions: BrushingSession[] }) {
  return (
    <View className="flex-1 flex-row items-end gap-[3px]">
      {sessions.map((session) => (
        <View
          className={`flex-1 rounded-[5px] bg-tag-teal-text ${session.durationSec >= goalSec ? "" : "opacity-50"}`}
          key={session.id}
          style={{ height: Math.min(1, session.durationSec / (goalSec * CHART_SCALE)) * CHART_HEIGHT }}
        />
      ))}
      {Array.from({ length: missed }, (_, index) => (
        <View className="flex-1 rounded-[5px] border border-dashed border-line-strong" key={index} style={{ height: MISSED_HEIGHT }} />
      ))}
    </View>
  );
}

function LegendItem({ className, label }: { className: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={`size-2.5 rounded-[3px] ${className}`} />
      <Text tone="muted" variant="caption">
        {label}
      </Text>
    </View>
  );
}

/** Woche: the seven days up to the shown one as bars per brushing, the numbers of the week and one row per day. */
export function BrushingWeekView({ byDay, day, goalSec, onOpenDay, perDay, today }: BrushingWeekViewProps) {
  const days = lastDays(day);
  const totals = brushingTotals(days.flatMap((entry) => byDay.get(entry) ?? []), goalSec);

  return (
    <View className="gap-4">
      <View className="gap-3 rounded-md border border-line bg-surface px-4 py-3.5">
        <View className="flex-row items-baseline justify-between gap-2">
          <Text variant="h6">{`${formatDayTitle(days[0])} bis ${formatDayTitle(day)}`}</Text>
          <Text tabular tone="muted" variant="bodyS">{`Ziel ${formatDuration(goalSec)} pro Mal`}</Text>
        </View>
        <View className="flex-row gap-2.5" style={{ height: CHART_HEIGHT }}>
          <View className="absolute left-0 right-0 border-t border-dashed border-line-strong" style={{ bottom: CHART_HEIGHT / CHART_SCALE }} />
          {days.map((entry) => {
            const sessions = byDay.get(entry) ?? [];
            // Today is still open, so nothing of it counts as missed yet.
            return <DayBars goalSec={goalSec} key={entry} missed={entry < today ? Math.max(0, perDay - sessions.length) : 0} sessions={sessions} />;
          })}
        </View>
        <View className="flex-row gap-2.5">
          {days.map((entry) => (
            <Text className="flex-1 text-center" key={entry} tone={entry === day ? "ink" : "muted"} variant="caption">
              {weekdayShort(entry)}
            </Text>
          ))}
        </View>
        <View className="flex-row flex-wrap gap-x-3.5 gap-y-1.5">
          <LegendItem className="bg-tag-teal-text" label="Ziel erreicht" />
          <LegendItem className="bg-tag-teal-text opacity-50" label="zu kurz" />
          <LegendItem className="border border-dashed border-line-strong" label="nicht geputzt" />
        </View>
        <View className="flex-row gap-3 border-t border-line pt-3">
          <StepsStat label="Geputzt" value={`${totals.count} von ${days.length * perDay}`} />
          <StepsStat label="Schnitt" value={totals.count === 0 ? "Keine" : formatDuration(totals.averageSec)} />
          <StepsStat label="Ziel erreicht" value={`${totals.reached} mal`} />
        </View>
      </View>
      <View className="overflow-hidden rounded-md border border-line bg-surface">
        {[...days].reverse().map((entry, index) => {
          const sessions = byDay.get(entry) ?? [];
          const times = sessions.map((session) => formatClock(session.startedAt)).join(" und ");
          return (
            <Pressable
              accessibilityLabel={`${weekdayLong(entry, today)}, ${times || "nichts geputzt"}`}
              accessibilityRole="button"
              className={`min-h-[52px] flex-row items-center gap-3 px-4 active:opacity-70 ${index < days.length - 1 ? "border-b border-line" : ""}`}
              key={entry}
              onPress={() => onOpenDay(entry)}
            >
              <Text className="w-24" variant="labelS">
                {weekdayLong(entry, today)}
              </Text>
              <Text className="min-w-0 flex-1" numberOfLines={1} tabular tone="muted" variant="bodyS">
                {times || "Noch nichts"}
              </Text>
              <Text tabular variant="labelS">
                {sessions.map((session) => formatDuration(session.durationSec)).join(", ")}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
