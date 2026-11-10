import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing } from "../../theme/tokens";

type ChipProps = {
  active?: boolean;
  count?: number;
  /** Small colored dot in front of the label, e.g. the lane color. */
  dotColor?: string;
  label: string;
  onPress?: () => void;
};

/** Filter chip. Same look as the lane chips in the todo widget on Heute. */
export function Chip({ active, count, dotColor, label, onPress }: ChipProps) {
  const colors = useThemeColors();
  const textColor = active ? colors.card : colors.textSoft;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(active) }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: active ? colors.text : colors.card },
        pressed && styles.pressed
      ]}
    >
      {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      {count !== undefined ? <Text style={[styles.count, { color: active ? colors.card : colors.muted }]}>{count}</Text> : null}
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  chip: {
    alignItems: "center",
    borderRadius: radius.full,
    flexDirection: "row",
    gap: 6,
    height: 34,
    paddingHorizontal: spacing.md
  },
  count: {
    fontSize: 13,
    fontWeight: "600",
    opacity: 0.8
  },
  dot: {
    borderRadius: 4,
    height: 7,
    width: 7
  },
  label: {
    fontSize: 13,
    fontWeight: "600"
  },
  pressed: {
    opacity: 0.7
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  }
});
