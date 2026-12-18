import { useEffect } from "react";
import {
  cancelAnimation,
  Easing,
  EasingFunction,
  SharedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming
} from "react-native-reanimated";

type LoopOptions = {
  /** Pause after each run before the next one starts. */
  delay?: number;
  easing?: EasingFunction;
  /** Wait before the first run, used to stagger rain drops. */
  offset?: number;
  /** Runs 0 to 1 and back to 0 instead of jumping back to 0. */
  pingPong?: boolean;
};

/**
 * A shared value that runs from 0 to 1 forever on the UI thread. The whole loop (repeat, ping pong, pauses) is one
 * Reanimated animation, so it keeps running while the JS thread is busy rendering. Stays at 0 when disabled.
 */
export function useLoopValue(
  enabled: boolean,
  duration: number,
  { delay = 0, easing = Easing.linear, offset = 0, pingPong = false }: LoopOptions = {}
): SharedValue<number> {
  const value = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(value);
    value.value = 0;
    if (!enabled) return undefined;

    const forward = withTiming(1, { duration, easing });
    const run = pingPong ? withSequence(forward, withTiming(0, { duration, easing })) : forward;
    // Without ping pong the value jumps back to 0 between runs, the pause is a hold at 1 followed by the jump.
    const cycle = delay ? withSequence(run, withDelay(delay, withTiming(pingPong ? 0 : 1, { duration: 0 }))) : run;
    value.value = withDelay(offset, withRepeat(cycle, -1, false));

    return () => cancelAnimation(value);
  }, [delay, duration, easing, enabled, offset, pingPong, value]);

  return value;
}
