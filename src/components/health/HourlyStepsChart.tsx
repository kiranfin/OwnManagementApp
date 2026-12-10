import { View } from "react-native";
import { formatSteps, peakHour } from "../../utils/steps";
import { Text } from "../ui/Text";

const HEIGHT = 96;
const AXIS = ["0 Uhr", "6", "12", "18", "24"];
const EMPTY_BAR = 3;

/** Steps per hour as 24 small bars, with the busiest hour named below. Board "Schritte", Tag. */
export function HourlyStepsChart({ hours }: { hours: number[] }) {
  const max = Math.max(...hours, 1);
  const peak = peakHour(hours);

  return (
    <View accessibilityLabel="Schritte über den Tag" className="gap-2 rounded-md border border-line bg-surface px-4 py-3.5">
      <View className="flex-row items-baseline justify-between">
        <Text variant="h6">Über den Tag</Text>
        <Text tone="muted" variant="bodyS">pro Stunde</Text>
      </View>
      <View className="flex-row items-end gap-[3px] border-b border-line" style={{ height: HEIGHT }}>
        {hours.map((steps, hour) => (
          <View
            className={`flex-1 rounded-t-[3px] ${steps > 0 ? "bg-tag-green-text" : "bg-surface-sunken"}`}
            key={hour}
            style={{ height: steps > 0 ? Math.max(EMPTY_BAR + 1, (steps / max) * (HEIGHT - 4)) : EMPTY_BAR }}
          />
        ))}
      </View>
      <View className="flex-row justify-between">
        {AXIS.map((label) => (
          <Text key={label} tone="muted" variant="caption">
            {label}
          </Text>
        ))}
      </View>
      <Text tone="soft" variant="bodyS">
        {peak ? `Am meisten um ${peak.hour} Uhr, ${formatSteps(peak.steps)} Schritte.` : "Noch keine Schritte heute."}
      </Text>
    </View>
  );
}
