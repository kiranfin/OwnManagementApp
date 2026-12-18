import { ComponentProps } from "react";
import { Pressable, StyleProp, ViewStyle } from "react-native";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { duration, easing } from "../../theme/motion";

/** Tiles and cards shrink to this while pressed; list rows only a little, they sit tight in a group. */
export const PRESS_SCALE = { row: 0.99, tile: 0.97 } as const;
const PRESSED_OPACITY = 0.88;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<ComponentProps<typeof Pressable>, "style"> & {
  /** Scale while pressed, `PRESS_SCALE.tile` by default. */
  pressedScale?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Pressable with the shared press feedback: it shrinks a little and gets slightly lighter while the finger is down, and
 * springs back on release. With "Bewegung reduzieren" it only gets lighter. Use it for tiles, cards and rows that open something.
 */
export function PressableScale({ onPressIn, onPressOut, pressedScale = PRESS_SCALE.tile, style, ...props }: PressableScaleProps) {
  const pressed = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pressed.value, [0, 1], [1, PRESSED_OPACITY]),
    transform: [{ scale: reducedMotion ? 1 : interpolate(pressed.value, [0, 1], [1, pressedScale]) }]
  }));

  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => {
        pressed.value = withTiming(1, { duration: duration.fast, easing: easing.standard });
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.value = withTiming(0, { duration: duration.fast, easing: easing.standard });
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}
    />
  );
}
