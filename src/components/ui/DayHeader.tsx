import { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "./Text";

type DayHeaderProps = {
  /** Button on the right, e.g. the reorder toggle. */
  action?: ReactNode;
  date: Date;
  /** One short line under the month, e.g. the greeting or how many todos are due. */
  summary?: string;
};

/** The signature of Heute: a big date numeral in accent color next to weekday and month. */
export function DayHeader({ action, date, summary }: DayHeaderProps) {
  const weekday = date.toLocaleDateString("de-DE", { weekday: "long" });
  const month = date.toLocaleDateString("de-DE", { month: "long", year: "numeric" });

  return (
    <View className="flex-row items-center gap-3 pt-2">
      <Text accessibilityLabel={`${weekday}, ${date.getDate()}. ${month}`} className="text-accent-text" tabular variant="numeral">
        {date.getDate()}
      </Text>
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="h3">
          {weekday}
        </Text>
        <Text numberOfLines={1} tone="soft" variant="body">
          {month}
        </Text>
        {summary ? (
          <Text className="mt-0.5" numberOfLines={2} tone="muted" variant="bodyS">
            {summary}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}
