import { ReactNode, useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { duration, easing } from "../../theme/motion";

type ProgressRingProps = {
  accessibilityLabel?: string;
  /** Content in the middle, e.g. the number and a caption. */
  children?: ReactNode;
  /** Fill color (a tag text color or the accent). */
  color: string;
  size: number;
  stroke: number;
  /** Track color: sunken on a surface, the surface on a tag colored widget. */
  trackColor: string;
  /** 0 to 1. */
  value: number;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
/** Below this share the fill is hidden, otherwise the round line cap would draw a dot on an empty ring. */
const EMPTY = 0.001;

/**
 * Round progress with rounded ends, starting at the top. It fills from empty when it appears and glides to a new value
 * (another day, more steps) on the UI thread. Used for the steps and the calories.
 */
export function ProgressRing({ accessibilityLabel, children, color, size, stroke, trackColor, value }: ProgressRingProps) {
  const reducedMotion = useReducedMotion();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  const clamped = Math.min(1, Math.max(0, value));
  const progress = useSharedValue(reducedMotion ? clamped : 0);

  useEffect(() => {
    progress.value = withTiming(clamped, { duration: reducedMotion ? 0 : duration.slow, easing: easing.standard });
  }, [clamped, progress, reducedMotion]);

  const fillProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
    strokeOpacity: progress.value > EMPTY ? 1 : 0
  }));

  return (
    <View accessibilityLabel={accessibilityLabel} accessibilityRole={accessibilityLabel ? "image" : undefined} className="items-center justify-center" style={{ height: size, width: size }}>
      <Svg height={size} width={size}>
        <Circle cx={center} cy={center} fill="none" r={radius} stroke={trackColor} strokeWidth={stroke} />
        <AnimatedCircle
          animatedProps={fillProps}
          cx={center}
          cy={center}
          fill="none"
          origin={`${center}, ${center}`}
          r={radius}
          rotation={-90}
          stroke={color}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeLinecap="round"
          strokeWidth={stroke}
        />
      </Svg>
      {children ? <View className="absolute items-center">{children}</View> : null}
    </View>
  );
}
