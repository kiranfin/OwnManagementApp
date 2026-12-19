import { createContext, useContext, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useScreenFocused } from "../../hooks/useScreenFocused";
import { useTokens } from "../../theme/useTokens";

const PULSE_MS = 800;
const DIM_OPACITY = 0.5;

/** The one pulse a whole placeholder list shares (1 = full, lower = dim). Null outside a list: the block then stands still. */
const PulseContext = createContext<SharedValue<number> | null>(null);

/** Placeholder shape. Reads the shared pulse of its `SkeletonRows`, so a list runs one animation instead of one per block. */
export function SkeletonBlock({ className }: { className?: string }) {
  const tokens = useTokens();
  const pulse = useContext(PulseContext);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: pulse ? pulse.value : 1 }));

  // The shape comes from `className` on a plain View, only the fill pulses (Uniwind classes are not applied to Animated views).
  return (
    <View className={`overflow-hidden ${className ?? ""}`}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: tokens.surfaceSunken }, animatedStyle]} />
    </View>
  );
}

/** A few placeholder rows (tile, two lines) for list screens while data loads. */
export function SkeletonRows({ count = 4 }: { count?: number }) {
  const reducedMotion = useReducedMotion();
  const focused = useScreenFocused();
  const pulse = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(pulse);
    pulse.value = 1;
    if (reducedMotion || !focused) return undefined;
    pulse.value = withRepeat(
      withSequence(withTiming(DIM_OPACITY, { duration: PULSE_MS, easing: Easing.inOut(Easing.quad) }), withTiming(1, { duration: PULSE_MS, easing: Easing.inOut(Easing.quad) })),
      -1,
      false
    );

    return () => cancelAnimation(pulse);
  }, [focused, pulse, reducedMotion]);

  return (
    <PulseContext.Provider value={pulse}>
      <View accessibilityLabel="Lädt" accessibilityLiveRegion="polite" className="overflow-hidden rounded-md border border-line bg-surface">
        {Array.from({ length: count }, (_, index) => (
          <View className="flex-row items-center gap-3 px-4 py-3" key={index}>
            <SkeletonBlock className="size-8 rounded-sm" />
            <View className="flex-1 gap-2">
              <SkeletonBlock className="h-3 w-3/4 rounded-full" />
              <SkeletonBlock className="h-2.5 w-1/2 rounded-full" />
            </View>
          </View>
        ))}
      </View>
    </PulseContext.Provider>
  );
}
