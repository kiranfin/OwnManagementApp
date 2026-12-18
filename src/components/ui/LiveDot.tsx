import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle } from "react-native-reanimated";
import { useLoopValue } from "../../hooks/useLoopValue";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useScreenFocused } from "../../hooks/useScreenFocused";
import { useTokens } from "../../theme/useTokens";

const SIZE = 8;
const PULSE_MS = 1100;
const DIM_OPACITY = 0.35;

/** Small green dot that pulses while a live connection is up. It stands still for "Bewegung reduzieren" and on a hidden screen. */
export function LiveDot() {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const focused = useScreenFocused();
  const pulse = useLoopValue(!reducedMotion && focused, PULSE_MS, { easing: Easing.inOut(Easing.quad), pingPong: true });
  const style = useAnimatedStyle(() => ({ opacity: 1 - (1 - DIM_OPACITY) * pulse.value }));

  return (
    <View accessibilityLabel="Live verbunden" accessible>
      <Animated.View style={[{ backgroundColor: tokens.success, borderRadius: SIZE, height: SIZE, width: SIZE }, style]} />
    </View>
  );
}
