import { ReactNode } from "react";
import { Pressable, StyleProp, View, ViewStyle } from "react-native";
import { twMerge } from "tailwind-merge";

type CardProps = {
  children: ReactNode;
  className?: string;
  onPress?: () => void;
  /** Layout overrides (flex, margin). Colors and radius stay with the card. */
  style?: StyleProp<ViewStyle>;
};

/** Surface with a hairline border. Radius 16, padding 16, no shadow. */
export function Card({ children, className, onPress, style }: CardProps) {
  const classes = twMerge("gap-3 rounded-md border border-line bg-surface p-4", className);

  if (onPress) {
    return (
      <Pressable accessibilityRole="button" className={`${classes} active:opacity-80`} onPress={onPress} style={style}>
        {children}
      </Pressable>
    );
  }

  return <View className={classes} style={style}>{children}</View>;
}
