import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { LucideIcon } from "./icons";
import { useThemeColors } from "../../store/theme.store";
import { radius, touchTarget } from "../../theme/tokens";

type IconButtonProps = {
  accessibilityLabel: string;
  /** Highlights the icon in the accent color, e.g. while refreshing. */
  active?: boolean;
  disabled?: boolean;
  icon: LucideIcon;
  onPress?: () => void;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

/** Round 44px button with an icon. Used in every screen header. */
export function IconButton({ accessibilityLabel, active, disabled, icon: Icon, onPress, size = 18, style }: IconButtonProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.card, borderColor: colors.border },
        (pressed || disabled) && styles.pressed,
        style
      ]}
    >
      <Icon color={active ? colors.accentText : colors.textSoft} size={size} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    height: touchTarget,
    justifyContent: "center",
    width: touchTarget
  },
  pressed: {
    opacity: 0.6
  }
});
