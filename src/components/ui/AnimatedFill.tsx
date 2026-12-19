import { useEffect } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { duration, easing } from "../../theme/motion";

type AnimatedFillProps = {
  /** Classes of the fill (color, radius). It always takes the full height of its track. */
  className?: string;
  /** Waits this long before it moves, for neighbours that fill one after the other. */
  delayMs?: number;
  /** For a color that is not a class, e.g. a macro color from `useTokens()`. */
  style?: StyleProp<ViewStyle>;
  /** 0 to 1. */
  value: number;
};

/** The filled part of a bar. It grows from empty when it appears and glides to a new value (`duration.slow`). */
export function AnimatedFill({ className, delayMs = 0, style, value }: AnimatedFillProps) {
  const reducedMotion = useReducedMotion();
  const clamped = Math.min(1, Math.max(0, value));
  const width = useSharedValue(reducedMotion ? clamped : 0);

  useEffect(() => {
    width.value = withDelay(reducedMotion ? 0 : delayMs, withTiming(clamped, { duration: reducedMotion ? 0 : duration.slow, easing: easing.standard }));
  }, [clamped, delayMs, reducedMotion, width]);

  const animated = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));

  // Uniwind classes only work on plain views, so the animated box sizes and the view inside carries the classes.
  return (
    <Animated.View style={[styles.box, animated]}>
      <View className={`h-full w-full ${className ?? ""}`} style={style} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({ box: { height: "100%" } });
