import { useIsFocused } from "@react-navigation/native";
import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useTokens } from "../../theme/useTokens";
import { WeatherKind } from "../../utils/weather";
import { Cloud, CloudFog, Moon, Sun, Zap } from "../ui/icons";

type LoopOptions = {
  /** Pause after each run before the next one starts. */
  delay?: number;
  easing?: (value: number) => number;
  /** Wait before the first run, used to stagger rain drops. */
  offset?: number;
  /** Runs 0 to 1 and back to 0 instead of jumping back to 0. */
  pingPong?: boolean;
};

/** An Animated.Value that runs from 0 to 1 forever on the native driver. Stays at 0 when disabled. */
function useLoop(enabled: boolean, duration: number, { delay = 0, easing = Easing.linear, offset = 0, pingPong = false }: LoopOptions = {}) {
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    value.setValue(0);
    if (!enabled) return;

    const steps: Animated.CompositeAnimation[] = [Animated.timing(value, { duration, easing, toValue: 1, useNativeDriver: true })];
    if (pingPong) steps.push(Animated.timing(value, { duration, easing, toValue: 0, useNativeDriver: true }));
    if (delay) steps.push(Animated.delay(delay));

    const loop = Animated.loop(Animated.sequence(steps));
    const timer = setTimeout(() => loop.start(), offset);

    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [delay, duration, easing, enabled, offset, pingPong, value]);

  return value;
}

type IconProps = {
  /** Fill behind clouds so they cover the sun or moon. Use the color of the surface the icon sits on. */
  backgroundColor?: string;
  color?: string;
  /** Set to false for icons in long lists. Reduced motion in the system settings also turns it off. */
  animated?: boolean;
  kind: WeatherKind;
  size: number;
  /** Stroke width in the 24px icon grid, like lucide's strokeWidth. */
  strokeWidth?: number;
};

const sway = Easing.inOut(Easing.sin);

/**
 * Weather icon built from lucide parts that move a little: the sun turns, clouds drift, rain and snow fall,
 * lightning flashes and the moon rocks. Each part is its own view so the native driver can animate it.
 */
export function AnimatedWeatherIcon({ animated = true, backgroundColor, color, kind, size, strokeWidth = 2 }: IconProps) {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  // A hidden screen (other tab, screen on top) keeps its views mounted. Looping there would keep the display drawing.
  const focused = useIsFocused();
  const enabled = animated && !reducedMotion && focused;
  const tint = color ?? tokens.accentText;
  const fill = backgroundColor ?? tokens.surface;
  const stroke = (strokeWidth * size) / 24;

  const spin = useLoop(enabled && (kind === "sun" || kind === "cloudSun"), 24000);
  const drift = useLoop(enabled && kind !== "sun" && kind !== "moon", 3200, { easing: sway, pingPong: true });
  const rock = useLoop(enabled && (kind === "moon" || kind === "cloudMoon"), 2600, { easing: sway, pingPong: true });

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const driftX = drift.interpolate({ inputRange: [0, 1], outputRange: [-size * 0.035, size * 0.035] });
  const rockDeg = rock.interpolate({ inputRange: [0, 1], outputRange: ["-9deg", "9deg"] });
  const twinkle = rock.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.25, 1, 0.25] });

  const iconProps = { absoluteStrokeWidth: true, color: tint, strokeWidth: stroke };

  if (kind === "sun") {
    return (
      <View style={{ height: size, width: size }}>
        <Animated.View style={{ transform: [{ rotate }] }}>
          <Sun {...iconProps} size={size} />
        </Animated.View>
      </View>
    );
  }

  if (kind === "moon") {
    return (
      <View style={{ height: size, width: size }}>
        <Animated.View style={{ transform: [{ rotate: rockDeg }] }}>
          <Moon {...iconProps} size={size} />
        </Animated.View>
        <Animated.View
          style={[styles.star, { backgroundColor: tint, height: size * 0.09, left: size * 0.74, opacity: twinkle, top: size * 0.16, width: size * 0.09 }]}
        />
      </View>
    );
  }

  if (kind === "fog") {
    return (
      <View style={{ height: size, width: size }}>
        <Animated.View style={{ transform: [{ translateX: driftX }] }}>
          <CloudFog {...iconProps} size={size} />
        </Animated.View>
      </View>
    );
  }

  if (kind === "cloudSun" || kind === "cloudMoon") {
    const small = size * 0.62;
    return (
      <View style={{ height: size, width: size }}>
        <Animated.View style={[styles.layer, { left: 0, top: 0, transform: [{ rotate: kind === "cloudSun" ? rotate : rockDeg }] }]}>
          {kind === "cloudSun" ? <Sun {...iconProps} size={small} /> : <Moon {...iconProps} size={small} />}
        </Animated.View>
        <Animated.View style={[styles.layer, { bottom: -size * 0.04, right: -size * 0.02, transform: [{ translateX: driftX }] }]}>
          <Cloud {...iconProps} fill={fill} size={size * 0.84} />
        </Animated.View>
      </View>
    );
  }

  if (kind === "cloud") {
    const backX = drift.interpolate({ inputRange: [0, 1], outputRange: [size * 0.04, -size * 0.04] });
    return (
      <View style={{ height: size, width: size }}>
        <Animated.View style={[styles.layer, { opacity: 0.45, right: 0, top: size * 0.04, transform: [{ translateX: backX }] }]}>
          <Cloud {...iconProps} size={size * 0.6} />
        </Animated.View>
        <Animated.View style={[styles.layer, { bottom: size * 0.02, left: 0, transform: [{ translateX: driftX }] }]}>
          <Cloud {...iconProps} fill={fill} size={size * 0.88} />
        </Animated.View>
      </View>
    );
  }

  // Rain, drizzle, snow and thunder: a cloud on top with things falling out of it.
  return (
    <View style={{ height: size, width: size }}>
      {kind === "thunder" ? (
        <Flash enabled={enabled} size={size} tint={tint} stroke={stroke} />
      ) : (
        [0.3, 0.5, 0.7].map((x, index) => (
          <Particle enabled={enabled} index={index} key={x} kind={kind} size={size} stroke={stroke} tint={tint} x={x} />
        ))
      )}
      <Animated.View style={[styles.layer, { left: size * 0.06, top: -size * 0.1, transform: [{ translateX: driftX }] }]}>
        <Cloud {...iconProps} fill={fill} size={size * 0.88} />
      </Animated.View>
    </View>
  );
}

function Particle({
  enabled,
  index,
  kind,
  size,
  stroke,
  tint,
  x
}: {
  enabled: boolean;
  index: number;
  kind: WeatherKind;
  size: number;
  stroke: number;
  tint: string;
  x: number;
}) {
  const snow = kind === "snow";
  const duration = snow ? 1900 : kind === "drizzle" ? 1300 : 850;
  const fall = useLoop(enabled, duration, { offset: index * (duration / 3) });
  const length = snow ? stroke * 1.8 : kind === "drizzle" ? size * 0.09 : size * 0.15;
  const width = snow ? stroke * 1.8 : stroke;
  const translateY = fall.interpolate({ inputRange: [0, 1], outputRange: [0, size * (snow ? 0.24 : 0.2)] });
  const translateX = fall.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, snow ? size * 0.05 : 0, 0] });
  // Without animation the drops just sit below the cloud.
  const opacity = enabled ? fall.interpolate({ inputRange: [0, 0.2, 0.75, 1], outputRange: [0, 1, 1, 0] }) : 1;

  return (
    <Animated.View
      style={[
        styles.layer,
        {
          backgroundColor: tint,
          borderRadius: width,
          height: length,
          left: size * x - width / 2,
          opacity,
          top: size * 0.62,
          transform: [{ translateX }, { translateY }],
          width
        }
      ]}
    />
  );
}

function Flash({ enabled, size, stroke, tint }: { enabled: boolean; size: number; stroke: number; tint: string }) {
  const cycle = useLoop(enabled, 2600);
  const opacity = enabled
    ? cycle.interpolate({ inputRange: [0, 0.7, 0.73, 0.76, 0.79, 0.84, 0.95, 1], outputRange: [0.2, 0.2, 1, 0.35, 1, 1, 0.2, 0.2] })
    : 1;

  return (
    <Animated.View style={[styles.layer, { left: size * 0.3, opacity, top: size * 0.5 }]}>
      <Zap absoluteStrokeWidth color={tint} size={size * 0.42} strokeWidth={stroke} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: "absolute"
  },
  star: {
    borderRadius: 999,
    position: "absolute"
  }
});
