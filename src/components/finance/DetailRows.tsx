import { View } from "react-native";
import { Text } from "../ui/Text";

export type DetailRow = { label: string; value: string };

/** Quiet label and value rows of a detail sheet, divided by hairlines. */
export function DetailRows({ rows }: { rows: DetailRow[] }) {
  return (
    <View>
      {rows.map((row, index) => (
        <View className={`min-h-12 flex-row items-center justify-between gap-4 py-2.5 ${index > 0 ? "border-t border-line" : ""}`} key={row.label}>
          <Text tone="muted" variant="body">
            {row.label}
          </Text>
          <Text className="min-w-0 shrink text-right" tabular variant="body">
            {row.value}
          </Text>
        </View>
      ))}
    </View>
  );
}
