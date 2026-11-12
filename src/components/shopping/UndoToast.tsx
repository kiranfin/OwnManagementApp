import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { RotateCcw } from "../ui/icons";

export type UndoToastValue = {
  /** Changes for every new toast, restarts the timer. */
  id: number;
  text: string;
};

type UndoToastProps = {
  onHide: () => void;
  onUndo: () => void;
  toast: UndoToastValue | null;
};

const visibleMs = 5000;

/** Short note at the bottom after deleting, with "Rückgängig". Hides itself after a few seconds. */
export function UndoToast({ onHide, onUndo, toast }: UndoToastProps) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    opacity.setValue(reducedMotion ? 1 : 0);
    if (!reducedMotion) Animated.timing(opacity, { duration: 300, toValue: 1, useNativeDriver: true }).start();
    const timer = setTimeout(onHide, visibleMs);
    return () => clearTimeout(timer);
  }, [toast?.id]);

  if (!toast) return null;

  return (
    <Animated.View accessibilityLiveRegion="polite" style={[styles.toast, { backgroundColor: colors.text, opacity }]}>
      <Text numberOfLines={2} style={[styles.text, { color: colors.card }]}>
        {toast.text}
      </Text>
      <Pressable
        accessibilityRole="button"
        hitSlop={4}
        onPress={onUndo}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        <RotateCcw color={colors.card} size={16} />
        <Text style={[styles.actionText, { color: colors.card }]}>Rückgängig</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  action: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: spacing.md
  },
  actionText: {
    fontSize: 15,
    fontWeight: "700"
  },
  pressed: {
    opacity: 0.6
  },
  text: {
    ...typography.body,
    flex: 1
  },
  toast: {
    alignItems: "center",
    borderRadius: radius.md,
    bottom: spacing.lg,
    elevation: 6,
    flexDirection: "row",
    gap: spacing.sm,
    left: 0,
    minHeight: 52,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    position: "absolute",
    right: 0,
    shadowColor: "#000000",
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 20
  }
});
