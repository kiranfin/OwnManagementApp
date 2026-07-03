import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { colors } from "../../theme/colors";

type PrimaryButtonProps = {
  children: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
};

export function PrimaryButton({ children, disabled, loading, onPress, variant = "primary" }: PrimaryButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        (pressed || disabled || loading) && styles.pressed
      ]}
    >
      {loading ? <ActivityIndicator color={variant === "secondary" ? colors.primary : "#FFFFFF"} /> : <Text style={[styles.text, variant === "secondary" && styles.secondaryText]}>{children}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: 8,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  danger: {
    backgroundColor: colors.danger
  },
  pressed: {
    opacity: 0.75
  },
  primary: {
    backgroundColor: colors.primary
  },
  secondary: {
    backgroundColor: "#EEF4FF",
    borderColor: colors.border,
    borderWidth: 1
  },
  secondaryText: {
    color: colors.primary
  },
  text: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700"
  }
});
