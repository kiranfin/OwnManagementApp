import { ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { LayoutChangeEvent, StyleSheet } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useRestCommit } from "../../hooks/useRestCommit";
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
/** Opacity of the old content while the new one is still loading (`pending`). */
const PENDING_OPACITY = 0.55;

type DaySwipeProps = {
  children: ReactNode;
  /** The finger started to drag: load the neighbours now so the next view is ready when the swipe ends. */
  onDragStart?: () => void;
  /** 1 after a swipe to the left (the next day, week or month), -1 after one to the right. */
  onStep: (direction: -1 | 1) => void;
  /**
   * The unit on screen, in an order that sorts like the units ("2026-12-18", "2026-W51"). Whenever it changes, by a swipe,
   * a tap on a day strip or an arrow, the new content slides in from the side it comes from.
   */
  pageKey: string;
  /** The content still shows the last unit while the new one loads: it is faded until then. */
  pending?: boolean;
  /**
   * false keeps the content in place: it neither follows the finger nor slides in, only the fade stays (and the numbers inside
   * count to their new value). For screens where moving the whole page sideways looks restless.
   */
  slide?: boolean;
};

/**
 * Swipe sideways to step by one unit (day, week, month) where the neighbours are not rendered beside the content.
 * The content follows the finger damped, and every change of `pageKey` slides the new content in from its side, so a
 * day change never looks like text that was just swapped. Children are laid out in a column with the screen gap.
 */
export function DaySwipe({ children, onDragStart, onStep, pageKey, pending = false, slide = true }: DaySwipeProps) {
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const opacity = useSharedValue(1);
  const reducedMotion = useReducedMotion();
  // New data often arrives while the content still slides, the rows would then stay measured beside their real place.
  const { restId, settle } = useRestCommit();
  const shownKey = useRef(pageKey);

  const commit = (direction: -1 | 1) => {
    haptic.tick();
    onStep(direction);
  };

  // Before the first paint of the new content, so it never shows in the old place for a frame.
  useLayoutEffect(() => {
    if (shownKey.current === pageKey) return;
    const direction = pageKey > shownKey.current ? 1 : -1;
    shownKey.current = pageKey;
    if (reducedMotion) {
      x.value = 0;
      return;
    }
    if (slide) {
      x.value = direction * ENTER_OFFSET;
      x.value = withTiming(0, { duration: duration.base, easing: easing.standard }, (finished) => {
        if (finished) runOnJS(settle)();
      });
    }
    opacity.value = ENTER_OPACITY;
    opacity.value = withTiming(pending ? PENDING_OPACITY : 1, { duration: duration.base, easing: easing.standard });
    // Only a new key starts the slide, `pending` is handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey]);

  useEffect(() => {
    opacity.value = withTiming(pending ? PENDING_OPACITY : 1, { duration: reducedMotion ? 0 : duration.fast, easing: easing.standard });
  }, [opacity, pending, reducedMotion]);

  const pan = Gesture.Pan()
    .activeOffsetX([-ACTIVE_OFFSET_X, ACTIVE_OFFSET_X])
    .failOffsetY([-FAIL_OFFSET_Y, FAIL_OFFSET_Y])
    .onStart(() => {
      if (onDragStart) runOnJS(onDragStart)();
    })
    .onUpdate((event) => {
      if (slide) x.value = event.translationX * DRAG_DAMPING;
    })
    .onEnd((event) => {
      const direction = swipeDirection(event.translationX, event.velocityX, width.value);
      // Back to the middle in any case: a step that is not possible (no future days) just snaps back, a real one is
      // overtaken by the slide of the new key.
      if (slide) {
        x.value = withSpring(0, spring, (finished) => {
          if (finished) runOnJS(settle)();
        });
      }
      if (direction !== 0) runOnJS(commit)(direction);
    });

  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateX: x.value }] }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View nativeID={restId} onLayout={(event: LayoutChangeEvent) => (width.value = event.nativeEvent.layout.width)} style={[styles.content, style]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

// Same gap as the screens it sits in, so wrapping the content changes nothing visually.
const styles = StyleSheet.create({ content: { gap: spacing.lg } });
