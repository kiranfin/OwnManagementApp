import { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useTokens } from "../../theme/useTokens";

const SIZE = 72;
const STROKE = 4;
const RADIUS = (SIZE - STROKE) / 2 - 6;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** An Animated.Value that runs from 0 to 1 forever on the native driver. Stays at 0 when disabled. */
function useLoop(enabled: boolean, duration: number, easing: (value: number) => number, pingPong = false) {
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    value.setValue(0);
    if (!enabled) return;

    const steps = [Animated.timing(value, { duration, easing, toValue: 1, useNativeDriver: true })];
    if (pingPong) steps.push(Animated.timing(value, { duration, easing, toValue: 0, useNativeDriver: true }));
    const loop = Animated.loop(Animated.sequence(steps));
    loop.start();

    return () => loop.stop();
  }, [duration, easing, enabled, pingPong, value]);

  return value;
}

const smooth = Easing.inOut(Easing.sin);

/**
 * Loading animation: a short accent arc circles a faint track while a soft halo and the center dot
 * breathe. Stands still (arc only) when "Bewegung reduzieren" is on.
 */
export function LoadingIndicator() {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const turn = useLoop(!reducedMotion, 1100, Easing.linear);
  const breathe = useLoop(!reducedMotion, 1100, smooth, true);

  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const haloScale = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] });
  const haloOpacity = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.9] });
  const dotScale = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.15] });

  return (
    <View accessibilityLabel="Lädt" accessibilityRole="progressbar" className="items-center justify-center" style={{ height: SIZE, width: SIZE }}>
      <Animated.View
        className="absolute rounded-full bg-accent-soft"
        style={{ height: SIZE, opacity: haloOpacity, transform: [{ scale: haloScale }], width: SIZE }}
      />
      <Animated.View style={{ position: "absolute", transform: [{ rotate }] }}>
        <Svg height={SIZE} width={SIZE}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} fill="none" r={RADIUS} stroke={tokens.line} strokeWidth={STROKE} />
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            fill="none"
            r={RADIUS}
            stroke={tokens.accent}
            strokeDasharray={`${CIRCUMFERENCE * 0.28} ${CIRCUMFERENCE}`}
            strokeLinecap="round"
            strokeWidth={STROKE}
          />
        </Svg>
      </Animated.View>
      <Animated.View className="size-2.5 rounded-full bg-accent" style={{ transform: [{ scale: dotScale }] }} />
    </View>
  );
}
