import { ReactNode } from "react";
import { View } from "react-native";
import { SleepNight, SleepStageKind } from "../../types";
import { isoToClock } from "../../utils/sleep";
import { Text } from "../ui/Text";

const HOUR_MS = 3_600_000;
const MIN_MS = 60_000;
const TICK_COUNT = 4;
const MIN_BLOCK_PERCENT = 0.6;
/** Rows of the stage lane from top to bottom, the way sleep apps draw them. */
const STAGE_ROWS: SleepStageKind[] = ["awake", "rem", "light", "deep"];
const STAGE_CLASS: Record<SleepStageKind, string> = { awake: "bg-tag-amber-text", deep: "bg-tag-night-text", light: "bg-tag-blue-text", rem: "bg-tag-plum-text" };
const STAGE_LABEL: Record<SleepStageKind, string> = { awake: "Wach", deep: "Tief", light: "Leicht", rem: "REM" };

type SleepTimelineProps = { alarmAt: number | null; night: SleepNight };

function Lane({ children, label }: { children: ReactNode; label: string }) {
  return (
    <View className="gap-1">
      <Text tone="muted" variant="caption">
        {label}
      </Text>
      {children}
    </View>
  );
}

/** "Die Nacht": the sleep as a bar from bedtime to wake time with the short awakenings cut out, the alarm as a marker and, for a watch night, the stages. */
export function SleepTimeline({ alarmAt, night }: SleepTimelineProps) {
  const bed = Date.parse(night.bedAt);
  const wake = Date.parse(night.wakeAt);
  const start = Math.floor(bed / HOUR_MS) * HOUR_MS;
  const end = Math.ceil(wake / HOUR_MS) * HOUR_MS;
  const span = end - start;
  const percent = (time: number) => Math.min(100, Math.max(0, ((time - start) / span) * 100));
  const ticks = Array.from({ length: TICK_COUNT + 1 }, (_, index) => start + (span / TICK_COUNT) * index);
  const alarm = alarmAt !== null && alarmAt >= start && alarmAt <= end ? alarmAt : null;

  return (
    <View className="gap-3">
      <Lane label="Schlaf">
        <View accessibilityLabel={`Schlaf von ${isoToClock(night.bedAt)} bis ${isoToClock(night.wakeAt)}`} className="h-9 overflow-hidden rounded-sm bg-surface-sunken">
          <View className="absolute inset-y-0 bg-tag-night-text" style={{ left: `${percent(bed)}%`, width: `${percent(wake) - percent(bed)}%` }} />
          {night.awakenings.map((awakening) => (
            <View
              className="absolute inset-y-0 bg-surface-sunken"
              key={awakening.at}
              style={{ left: `${percent(Date.parse(awakening.at))}%`, width: `${Math.max(MIN_BLOCK_PERCENT, (awakening.min * MIN_MS * 100) / span)}%` }}
            />
          ))}
          {alarm !== null ? <View accessibilityLabel="Wecker" className="absolute inset-y-0 w-0.5 bg-tag-amber-text" style={{ left: `${percent(alarm)}%` }} /> : null}
        </View>
      </Lane>
      {night.stages ? (
        <Lane label="Phasen">
          <View className="gap-0.5">
            {STAGE_ROWS.map((row) => (
              <View accessibilityLabel={STAGE_LABEL[row]} className="h-2.5 rounded-xs bg-surface-sunken" key={row}>
                {night.stages
                  ?.filter((block) => block.stage === row)
                  .map((block) => (
                    <View
                      className={`absolute inset-y-0 rounded-xs ${STAGE_CLASS[row]}`}
                      key={block.startAt}
                      style={{ left: `${percent(Date.parse(block.startAt))}%`, width: `${Math.max(MIN_BLOCK_PERCENT, percent(Date.parse(block.endAt)) - percent(Date.parse(block.startAt)))}%` }}
                    />
                  ))}
              </View>
            ))}
          </View>
        </Lane>
      ) : null}
      <View className="flex-row justify-between">
        {ticks.map((tick) => (
          <Text key={tick} tabular tone="muted" variant="caption">
            {isoToClock(new Date(tick).toISOString())}
          </Text>
        ))}
      </View>
    </View>
  );
}
