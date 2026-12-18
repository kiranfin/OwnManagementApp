import { ReactNode } from "react";
import { LayoutChangeEvent, StyleSheet } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { duration, easing, spring } from "../../theme/motion";
import { spacing } from "../../theme/tokens";
import { haptic } from "../../utils/haptics";
import { swipeDirection } from "../../utils/swipeCommit";

/** The content follows the finger by this share only, it is a hint, not a page. */
const DRAG_DAMPING = 0.35;
const ACTIVE_OFFSET_X = 16;
const FAIL_OFFSET_Y = 10;
/** The new content slides in from this far away and from this opacity. */
const ENTER_OFFSET = 36;
const ENTER_OPACITY = 0.35;

type DaySwipeProps = {
  children: ReactNode;
  /** The finger started to drag: load the neighbours now so the next view is ready when the swipe ends. */
  onDragStart?: () => void;
  /** 1 after a swipe to the left (the next day, week or month), -1 after one to the right. */
  onStep: (direction: -1 | 1) => void;
};

/**
 * Swipe sideways to step by one unit (day, week, month) where the neighbours are not rendered beside the content.
 * The content follows the finger damped, a committed swipe changes the unit and the new content slides in from the side.
 * Children are laid out in a column with the screen gap.
 */
export function DaySwipe({ children, onDragStart, onStep }: DaySwipeProps) {
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const opacity = useSharedValue(1);
  const reducedMotion = useReducedMotion();

  const commit = (direction: -1 | 1) => {
    haptic.tick();
    onStep(direction);
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-ACTIVE_OFFSET_X, ACTIVE_OFFSET_X])
    .failOffsetY([-FAIL_OFFSET_Y, FAIL_OFFSET_Y])
    .onStart(() => {
      if (onDragStart) runOnJS(onDragStart)();
    })
    .onUpdate((event) => {
      x.value = event.translationX * DRAG_DAMPING;
    })
    .onEnd((event) => {
      const direction = swipeDirection(event.translationX, event.velocityX, width.value);
      if (direction === 0) {
        x.value = withSpring(0, spring);
        return;
      }
      runOnJS(commit)(direction);
      if (reducedMotion) {
        x.value = 0;
        return;
      }
      x.value = direction * ENTER_OFFSET;
      opacity.value = ENTER_OPACITY;
      x.value = withTiming(0, { duration: duration.base, easing: easing.standard });
      opacity.value = withTiming(1, { duration: duration.base, easing: easing.standard });
    });

  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateX: x.value }] }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View onLayout={(event: LayoutChangeEvent) => (width.value = event.nativeEvent.layout.width)} style={[styles.content, style]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

// Same gap as the screens it sits in, so wrapping the content changes nothing visually.
const styles = StyleSheet.create({ content: { gap: spacing.lg } });
