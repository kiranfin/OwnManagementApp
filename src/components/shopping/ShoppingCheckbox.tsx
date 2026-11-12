import { useRef } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useThemeColors } from "../../store/theme.store";
import { Check } from "../ui/icons";

type ShoppingCheckboxProps = {
  checked: boolean;
  label: string;
  onPress: () => void;
};

/** Square checkbox with rounded corners, filled in the accent color when checked. */
export function ShoppingCheckbox({ checked, label, onPress }: ShoppingCheckboxProps) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;

  const press = () => {
    if (!checked && !reducedMotion) {
      scale.setValue(0.82);
      Animated.spring(scale, { friction: 4, tension: 220, toValue: 1, useNativeDriver: true }).start();
    }
    onPress();
  };

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      hitSlop={4}
      onPress={press}
      style={styles.target}
    >
      <Animated.View
        style={[
          styles.box,
          checked ? { backgroundColor: colors.accent, borderColor: colors.accent } : { borderColor: colors.muted },
          { transform: [{ scale }] }
        ]}
      >
        {checked ? <Check color="#FFFFFF" size={14} strokeWidth={3.5} /> : null}
      </Animated.View>
    </Pressable>
  );
}

/** Dashed placeholder box in the add row, same size as the checkbox. */
export function ShoppingCheckboxPlaceholder() {
  const colors = useThemeColors();

  return (
    <View style={styles.target}>
      <View style={[styles.box, styles.dashed, { borderColor: colors.muted }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    borderRadius: 7,
    borderWidth: 2,
    height: 22,
    justifyContent: "center",
    width: 22
  },
  dashed: {
    borderStyle: "dashed",
    opacity: 0.6
  },
  target: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 40
  }
});
