import { useEffect, useRef } from "react";
import { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { duration, spring } from "../theme/motion";
import { useReducedMotion } from "./useReducedMotion";

/** How far the check mark grows before it settles. */
const POP_SCALE = 1.15;

/**
 * Style for a check box that pops when it becomes checked: grows a little, then springs back. Nothing happens on the first
 * render or when it is unchecked, and not with "Bewegung reduzieren".
 */
export function useCheckPop(checked: boolean) {
  const scale = useSharedValue(1);
  const reducedMotion = useReducedMotion();
  const wasChecked = useRef(checked);

  useEffect(() => {
    if (checked && !wasChecked.current && !reducedMotion) {
      scale.value = withSequence(withTiming(POP_SCALE, { duration: duration.fast / 2 }), withSpring(1, spring));
    }
    wasChecked.current = checked;
  }, [checked, reducedMotion, scale]);

  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}
