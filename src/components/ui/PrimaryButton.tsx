import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";
import { useThemeColors } from "../../store/theme.store";

type PrimaryButtonProps = {
  children: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  variant?: "primary" | "secondary" | "danger";
};

export function PrimaryButton({ children, disabled, loading, onPress, style, variant = "primary" }: PrimaryButtonProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === "primary" && { backgroundColor: colors.primary },
        variant === "secondary" && { backgroundColor: colors.accentSoft, borderColor: colors.border, borderWidth: 1 },
        variant === "danger" && { backgroundColor: colors.danger },
        (pressed || disabled || loading) && styles.pressed,
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "secondary" ? colors.primary : "#FFFFFF"} />
      ) : (
        <Text style={[styles.text, variant === "secondary" && { color: colors.primary }]}>{children}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: 14,
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  pressed: {
    opacity: 0.75
  },
  text: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800"
  }
});
