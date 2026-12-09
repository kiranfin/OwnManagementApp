import { Pressable, View } from "react-native";
import { NutritionStatsDay } from "../../types";
import { dayDot, formatDayTitle } from "../../utils/nutritionDay";
import { parseIsoDate } from "../../utils/todoDates";
import { Text } from "../ui/Text";

type NutritionDayStripProps = {
  days: string[];
  onSelect: (day: string) => void;
  selected: string;
  stats: Map<string, NutritionStatsDay>;
};

const DOT_CLASS = { none: "bg-transparent", ok: "bg-success", over: "bg-danger" } as const;

/** Seven days. The selected one is soft accent, the dot is green in goal, red over the goal and missing without entries. */
export function NutritionDayStrip({ days, onSelect, selected, stats }: NutritionDayStripProps) {
  return (
    <View className="flex-row gap-1">
      {days.map((day) => {
        const date = parseIsoDate(day) ?? new Date();
        const active = day === selected;
        const weekday = date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "").slice(0, 2);

        return (
          <Pressable
            accessibilityLabel={formatDayTitle(day)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            className={`h-16 min-w-0 flex-1 items-center justify-center gap-0.5 rounded-[14px] active:opacity-70 ${active ? "bg-accent-soft" : ""}`}
            key={day}
            onPress={() => onSelect(day)}
          >
            <Text tone={active ? "accent" : "muted"} variant="caption">
              {weekday}
            </Text>
            <Text tabular tone={active ? "accent" : "soft"} variant="h6">
              {date.getDate()}
            </Text>
            <View className={`size-1.5 rounded-full ${DOT_CLASS[dayDot(stats.get(day))]}`} />
          </Pressable>
        );
      })}
    </View>
  );
}
