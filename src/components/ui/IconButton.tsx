import { Pressable } from "react-native";
import { tv } from "tailwind-variants";
import { useTokens } from "../../theme/useTokens";
import { LucideIcon } from "./icons";

const iconButton = tv({
  base: "size-11 items-center justify-center rounded-full",
  variants: {
    tone: { surface: "border border-line bg-surface", sunken: "size-9 bg-surface-sunken", plain: "" },
    active: { true: "border-0 bg-accent-soft" },
    pressed: { true: "opacity-70" },
    disabled: { true: "opacity-40" }
  }
});

type IconButtonProps = {
  accessibilityLabel: string;
  /** Highlights the button in the accent color, e.g. while refreshing or while search is open. */
  active?: boolean;
  disabled?: boolean;
  icon: LucideIcon;
  onPress?: () => void;
  size?: number;
  tone?: "surface" | "sunken" | "plain";
};

/** Round 44px button with an icon. Used in every screen header. */
export function IconButton({ accessibilityLabel, active, disabled, icon: Icon, onPress, size = 20, tone = "surface" }: IconButtonProps) {
  const tokens = useTokens();

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled), selected: Boolean(active) }}
      className={iconButton({ active, disabled, tone })}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
    >
      <Icon color={active ? tokens.accentText : tokens.ink} size={size} />
    </Pressable>
  );
}
