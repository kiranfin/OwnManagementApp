import { ReactNode } from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import { twMerge } from "tailwind-merge";
import { PressableScale } from "./PressableScale";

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
      <PressableScale accessibilityRole="button" className={classes} onPress={onPress} style={style}>
        {children}
      </PressableScale>
    );
  }

  return <View className={classes} style={style}>{children}</View>;
}
