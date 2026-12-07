import { View } from "react-native";
import { Text } from "./Text";

type ProgressBarProps = {
  /** 0 to 1. */
  value: number;
  label?: string;
  /** Text on the right of the label row, e.g. "42 %". */
  valueLabel?: string;
};

/** 8px track with an accent fill. Used in Watchlist and Server. */
export function ProgressBar({ label, value, valueLabel }: ProgressBarProps) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);

  return (
    <View className="gap-1.5">
      {label || valueLabel ? (
        <View className="flex-row justify-between">
          <Text tone="soft" variant="bodyS">
            {label}
          </Text>
          <Text tabular tone="soft" variant="bodyS">
            {valueLabel}
          </Text>
        </View>
      ) : null}
      <View accessibilityRole="progressbar" accessibilityValue={{ max: 100, min: 0, now: percent }} className="h-2 overflow-hidden rounded-full bg-surface-sunken">
        <View className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
      </View>
    </View>
  );
}
