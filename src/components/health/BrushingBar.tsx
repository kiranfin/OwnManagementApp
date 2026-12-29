import { View } from "react-native";
import { BrushingSession } from "../../types";
import { barShare, formatDuration, pressureSplit } from "../../utils/brushing";

const PERCENT = 100;

export const PRESSURE_FILL = { good: "bg-tag-teal-text", high: "bg-warning", low: "bg-tag-teal-text opacity-50" };

/** The duration of one brushing against the goal mark, split by too little, right and too much pressure. */
export function BrushingBar({ goalSec, large, session }: { goalSec: number; large?: boolean; session: BrushingSession }) {
  const share = barShare(session.durationSec, goalSec);
  const split = pressureSplit(session);
  const label = split
    ? `${split.low} Sekunden zu wenig Druck, ${split.good} gut, ${split.high} zu viel`
    : `${formatDuration(session.durationSec)} von ${formatDuration(goalSec)} Minuten`;

  return (
    <View accessibilityLabel={label} accessibilityRole="image" accessible className={`rounded-full bg-surface-sunken ${large ? "h-4" : "h-3"}`}>
      <View className="h-full flex-row overflow-hidden rounded-full" style={{ width: `${share.fill * PERCENT}%` }}>
        {split ? (
          <>
            <View className={PRESSURE_FILL.low} style={{ flex: split.low }} />
            <View className={PRESSURE_FILL.good} style={{ flex: split.good }} />
            <View className={PRESSURE_FILL.high} style={{ flex: split.high }} />
          </>
        ) : (
          // A typed entry: the app knows nothing about its pressure.
          <View className="flex-1 bg-line-strong" />
        )}
      </View>
      <View className="absolute w-0.5 rounded-full bg-ink" style={{ bottom: -4, left: `${share.goal * PERCENT}%`, top: -4 }} />
    </View>
  );
}
