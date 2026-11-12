import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { spacing } from "../../theme/tokens";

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
        variant === "secondary" && { backgroundColor: colors.accentSoft },
        variant === "danger" && { backgroundColor: colors.dangerSoft },
        (pressed || disabled || loading) && styles.pressed,
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "secondary" ? colors.accentText : variant === "danger" ? colors.dangerText : "#FFFFFF"} />
      ) : (
        <Text
          style={[
            styles.text,
            variant === "secondary" && { color: colors.accentText },
            variant === "danger" && { color: colors.dangerText }
          ]}
        >
          {children}
        </Text>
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
    paddingHorizontal: spacing.lg,
    paddingVertical: 12
  },
  pressed: {
    opacity: 0.75
  },
  text: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600"
  }
});
