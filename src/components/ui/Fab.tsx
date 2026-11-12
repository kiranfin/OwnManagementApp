import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";
import { LucideIcon, Plus } from "./icons";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing } from "../../theme/tokens";

type FabProps = {
  icon?: LucideIcon;
  /** Short label, e.g. "Todo" or "Aufgabe". The plus icon already says "new". */
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Floating create button, bottom right. Every list module uses this one. */
export function Fab({ icon: Icon = Plus, label, onPress, style }: FabProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      accessibilityLabel={`Neu: ${label}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.fab, { backgroundColor: colors.primary, shadowColor: colors.primary }, pressed && styles.pressed, style]}
    >
      <Icon color="#FFFFFF" size={20} strokeWidth={2.4} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    alignItems: "center",
    borderRadius: radius.full,
    // The screen content already has 16px padding, so 0 keeps the same gap to the tab bar as to the side edge.
    bottom: 0,
    elevation: 6,
    flexDirection: "row",
    gap: spacing.sm,
    height: 52,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xl,
    position: "absolute",
    right: 0,
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 16
  },
  label: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600"
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }]
  }
});
