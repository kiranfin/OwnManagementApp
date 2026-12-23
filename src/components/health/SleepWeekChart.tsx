import { View } from "react-native";
import { SleepNight } from "../../types";
import { formatMinuteOfDay, minuteOfDay, SleepTone, sleepTone } from "../../utils/sleep";
import { Text } from "../ui/Text";

/** The chart runs from 20:00 to 11:00 the next day, so a bar floats from the bedtime to the wake time. */
const CHART_START_MIN = 20 * 60;
const CHART_SPAN_MIN = 15 * 60;
const MINUTES_PER_DAY = 1440;
const GRID_STEP_MIN = 4 * 60;
const BAR_CLASS: Record<SleepTone, string> = { fair: "bg-tag-amber-text", good: "bg-tag-night-text", short: "bg-tag-red-text" };

export type SleepBar = { current: boolean; key: string; label: string; night: SleepNight | undefined };

function share(minute: number) {
  const relative = (minute - CHART_START_MIN + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return Math.min(1, relative / CHART_SPAN_MIN);
}

/** Floating bars from bedtime to wake time, one column per day, with the clock times on the left. */
export function SleepWeekChart({ bars, goalMin, height }: { bars: SleepBar[]; goalMin: number; height: number }) {
  const gridTimes = Array.from({ length: CHART_SPAN_MIN / GRID_STEP_MIN + 1 }, (_, index) => CHART_START_MIN + index * GRID_STEP_MIN).filter((minute) => minute - CHART_START_MIN <= CHART_SPAN_MIN);

  return (
    <View className="flex-row gap-2">
      <View style={{ height }}>
        {gridTimes.map((minute) => (
          <Text className="absolute" key={minute} style={{ top: `${((minute - CHART_START_MIN) / CHART_SPAN_MIN) * 100}%` }} tabular tone="muted" variant="caption">
            {formatMinuteOfDay(minute)}
          </Text>
        ))}
      </View>
      <View className="flex-1 gap-1.5">
        <View className="flex-row gap-1.5" style={{ height }}>
          {bars.map((bar) => {
            const top = bar.night ? share(minuteOfDay(bar.night.bedAt)) : 0;
            const bottom = bar.night ? share(minuteOfDay(bar.night.wakeAt)) : 0;
            return (
              <View accessibilityLabel={bar.night ? `${bar.label}, ${Math.round(bar.night.asleepMin / 6) / 10} Stunden` : `${bar.label}, keine Nacht`} className="flex-1 rounded-xs bg-surface-sunken" key={bar.key}>
                {bar.night ? (
                  <View
                    className={`absolute inset-x-0 rounded-xs ${BAR_CLASS[sleepTone(bar.night.asleepMin, goalMin)]} ${bar.current ? "opacity-100" : "opacity-80"}`}
                    style={{ height: `${Math.max(2, (bottom - top) * 100)}%`, top: `${top * 100}%` }}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
        <View className="flex-row gap-1.5">
          {bars.map((bar) => (
            <Text className={`flex-1 text-center ${bar.current ? "font-semibold" : ""}`} key={bar.key} tone={bar.current ? "ink" : "muted"} variant="caption">
              {bar.label}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}
