import { View } from "react-native";
import { AnimatedFill } from "./AnimatedFill";
import { Text } from "./Text";

type ProgressTone = "accent" | "amber" | "green";

type ProgressBarProps = {
  /** Fill in a color that is not a tone, e.g. the color of a course. Sits on the sunken track like the accent. */
  color?: string;
  /** 0 to 1. */
  value: number;
  label?: string;
  /** Text on the right of the label row, e.g. "42 %". */
  valueLabel?: string;
  /**
   * Accent (default) sits on a surface with a sunken track. A tag tone sits on its own tag background (the CoC war board,
   * the Tischtennis ticket): fill in the tag text color, track in the same color at low opacity.
   */
  tone?: ProgressTone;
  /** Fills from the right edge, for the opponent's side of a score board. */
  reverse?: boolean;
  /** 4px instead of 8px, for a secondary bar under a main one. */
  thin?: boolean;
};

const FILL: Record<ProgressTone, string> = {
  accent: "bg-accent",
  amber: "bg-tag-amber-text",
  green: "bg-tag-green-text"
};

/** Track with a filled share that glides to a new value. Used in Watchlist, Server and the CoC war board. */
export function ProgressBar({ color, label, reverse, thin, tone = "accent", value, valueLabel }: ProgressBarProps) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  const track = tone === "accent" ? "bg-surface-sunken" : "";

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
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ max: 100, min: 0, now: percent }}
        className={`overflow-hidden rounded-full ${thin ? "h-1" : "h-2"} ${track} ${reverse ? "flex-row justify-end" : ""}`}
      >
        {tone === "accent" ? null : <View className={`absolute inset-0 opacity-20 ${FILL[tone]}`} />}
        <AnimatedFill className={color ? "rounded-full" : `rounded-full ${FILL[tone]}`} style={color ? { backgroundColor: color } : undefined} value={value} />
      </View>
    </View>
  );
}
