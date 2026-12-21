import { Button as HeroButton } from "heroui-native";
import { ReactNode } from "react";
import { ActivityIndicator, StyleProp, ViewStyle } from "react-native";
import { tv } from "tailwind-variants";
import { useTokens } from "../../theme/useTokens";
import { LucideIcon } from "./icons";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger-text" | "danger" | "danger-soft";

const button = tv({
  base: "rounded-sm",
  variants: {
    size: { md: "h-12 px-5", sm: "h-9 px-4" },
    variant: {
      primary: "bg-accent",
      secondary: "bg-accent-soft",
      outline: "border border-line-strong bg-transparent",
      ghost: "bg-transparent px-3",
      "danger-text": "bg-transparent px-3",
      danger: "bg-danger",
      "danger-soft": "bg-danger-soft"
    },
    block: { true: "w-full" }
  }
});

const label = tv({
  base: "font-semibold",
  variants: {
    size: { md: "text-base", sm: "text-sm" },
    variant: {
      primary: "text-on-accent",
      secondary: "text-accent-text",
      outline: "text-ink",
      ghost: "text-accent-text",
      "danger-text": "text-danger-text",
      danger: "text-on-danger",
      "danger-soft": "text-danger-text"
    }
  }
});

type ButtonProps = {
  /** Stretches the button over the full width. */
  block?: boolean;
  children: ReactNode;
  disabled?: boolean;
  icon?: LucideIcon;
  /** Shows a spinner instead of the label and ignores presses (saving, sending). */
  loading?: boolean;
  onPress: () => void;
  size?: "md" | "sm";
  /** Layout only (flex, alignSelf, margin). */
  style?: StyleProp<ViewStyle>;
  variant?: ButtonVariant;
};

/** Text button. md is 48px, sm is 36px. Colors come only from tokens. */
export function Button({ block, children, disabled, icon: Icon, loading, onPress, size = "md", style, variant = "primary" }: ButtonProps) {
  const tokens = useTokens();
  const contentColor = {
    primary: tokens.onAccent,
    secondary: tokens.accentText,
    outline: tokens.ink,
    ghost: tokens.accentText,
    "danger-text": tokens.dangerText,
    danger: tokens.onDanger,
    "danger-soft": tokens.dangerText
  }[variant];

  return (
    <HeroButton
      accessibilityState={{ busy: loading, disabled: disabled || loading }}
      className={button({ block, size, variant })}
      hitSlop={size === "sm" ? 4 : undefined}
      isDisabled={disabled || loading}
      onPress={onPress}
      style={style}
      variant={heroVariant(variant)}
    >
      {loading ? (
        <ActivityIndicator color={contentColor} size="small" />
      ) : (
        <>
          {Icon ? <Icon color={contentColor} size={18} /> : null}
          <HeroButton.Label className={label({ size, variant })}>{children}</HeroButton.Label>
        </>
      )}
    </HeroButton>
  );
}

function heroVariant(variant: ButtonVariant) {
  if (variant === "primary") return "primary";
  if (variant === "outline") return "outline";
  if (variant === "ghost" || variant === "danger-text") return "ghost";
  if (variant === "danger") return "danger";
  if (variant === "danger-soft") return "danger-soft";
  return "secondary";
}
