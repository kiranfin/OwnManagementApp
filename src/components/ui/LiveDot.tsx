import { useIsFocused } from "@react-navigation/native";
import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";

const SIZE = 8;
const PULSE_MS = 1100;
const DIM_OPACITY = 0.35;

/** Small green dot that pulses while a live connection is up. It stands still for "Bewegung reduzieren" and on a hidden screen. */
export function LiveDot() {
  const reducedMotion = useReducedMotion();
  const focused = useIsFocused();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reducedMotion || !focused) {
      opacity.setValue(1);
      return undefined;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { duration: PULSE_MS, toValue: DIM_OPACITY, useNativeDriver: true }),
        Animated.timing(opacity, { duration: PULSE_MS, toValue: 1, useNativeDriver: true })
      ])
    );
    loop.start();

    return () => loop.stop();
  }, [focused, opacity, reducedMotion]);

  return (
    <View accessibilityLabel="Live verbunden" accessible>
      <Animated.View className="rounded-full bg-success" style={{ height: SIZE, opacity, width: SIZE }} />
    </View>
  );
}
