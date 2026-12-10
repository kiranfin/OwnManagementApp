import { View } from "react-native";
import { Text } from "../ui/Text";

export type StepsBar = { key: string; label: string; steps: number; /** Today, or the day the chart is about: its label is darker. */ current?: boolean };

type StepsBarChartProps = { bars: StepsBar[]; goal: number; height: number };

/** Headroom above the goal line, so a bar that just reaches the goal does not touch the top. */
const GOAL_HEADROOM = 1.1;
const MIN_BAR = 3;

/** Bars of steps per day with a goal line. Days that reached the goal are filled dark green, the others light. */
export function StepsBarChart({ bars, goal, height }: StepsBarChartProps) {
  const max = Math.max(goal * GOAL_HEADROOM, ...bars.map((bar) => bar.steps), 1);
  const goalBottom = (goal / max) * height;

  return (
    <View className="gap-1.5">
      <View className="flex-row items-end gap-2.5" style={{ height }}>
        <View className="absolute inset-x-0 h-px bg-line-strong" pointerEvents="none" style={{ bottom: goalBottom }} />
        {bars.map((bar) => (
          <View
            className={`flex-1 rounded-t-sm ${bar.steps >= goal ? "bg-tag-green-text" : "bg-tag-green"}`}
            key={bar.key}
            style={{ height: bar.steps > 0 ? Math.max(MIN_BAR, (bar.steps / max) * height) : MIN_BAR }}
          />
        ))}
      </View>
      <View className="flex-row gap-2.5">
        {bars.map((bar) => (
          <Text className="flex-1 text-center" key={bar.key} tone={bar.current ? "ink" : "muted"} variant="caption">
            {bar.label}
          </Text>
        ))}
      </View>
    </View>
  );
}
