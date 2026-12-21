import { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { LucideIcon } from "./icons";
import { Text } from "./Text";

type ChipProps = {
  active?: boolean;
  count?: number;
  /** Small colored dot in front of the label, e.g. the lane color. */
  dotColor?: string;
  /** Small icon in front of the label, e.g. the GPS icon for the own location in Wetter. */
  icon?: LucideIcon;
  label: string;
  /** Free content in front of the label, e.g. a small avatar. Replaces the dot and the icon. */
  leading?: ReactNode;
  onPress?: () => void;
};

/** Filter chip, 36px. Selected = soft accent background with accent text. */
export function Chip({ active, count, dotColor, icon: Icon, label, leading, onPress }: ChipProps) {
  const tokens = useTokens();
  const contentColor = active ? tokens.accentText : tokens.inkSoft;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(active) }}
      className={`h-9 flex-row items-center gap-1.5 rounded-full px-3 active:opacity-70 ${active ? "bg-accent-soft" : "border border-line bg-surface"}`}
      hitSlop={4}
      onPress={onPress}
    >
      {leading}
      {dotColor ? <View className="size-2 rounded-full" style={{ backgroundColor: dotColor }} /> : null}
      {Icon ? <Icon color={contentColor} size={14} /> : null}
      <Text tone={active ? "accent" : "soft"} variant="labelS">
        {label}
      </Text>
      {count !== undefined ? (
        <Text className="opacity-75" tabular tone={active ? "accent" : "muted"} variant="bodyS">
          {count}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Wrapping row of chips with the 8px gap of the design system. */
export function ChipRow({ children }: { children: ReactNode }) {
  return <View className="flex-row flex-wrap gap-2">{children}</View>;
}
