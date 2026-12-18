import { ReactNode, Ref, useCallback, useImperativeHandle, useLayoutEffect, useState } from "react";
import { LayoutChangeEvent, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { duration, easing, spring } from "../../theme/motion";
import { haptic } from "../../utils/haptics";
import { swipeDirection } from "../../utils/swipeCommit";

/** Horizontal movement before the pager takes the touch, and vertical movement after which a scroll wins. */
const ACTIVE_OFFSET_X = 12;
const FAIL_OFFSET_Y = 10;

export type PageOffset = -1 | 0 | 1;

export type SwipePagerHandle = {
  /** Slides to the next (1) or previous (-1) page like a swipe would, for the arrow buttons. */
  go: (direction: -1 | 1) => void;
};

type SwipePagerProps = {
  /** Class of the clipping container, e.g. "flex-1". */
  className?: string;
  /** Called after the slide, the parent moves its state by one page. */
  onShift: (direction: -1 | 1) => void;
  /** Changes whenever the shown page changes (also by buttons). Puts the strip back to the middle page. */
  pageKey: string;
  ref?: Ref<SwipePagerHandle>;
  /** Content of the page before (-1), the shown one (0) and the next (1). Memoize the pages, only the middle one changes per swipe. */
  renderPage: (offset: PageOffset) => ReactNode;
};

const OFFSETS: PageOffset[] = [-1, 0, 1];

/**
 * Swipe between pages (months, weeks): the neighbours sit beside the shown page, so the finger drags real content.
 * A short drag snaps back, a long one or a quick flick slides on and calls `onShift`. Vertical scrolling stays with the parent.
 */
export function SwipePager({ className, onShift, pageKey, ref, renderPage }: SwipePagerProps) {
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const pageWidth = useSharedValue(0);
  const reducedMotion = useReducedMotion();
  const slideMs = reducedMotion ? 0 : duration.base;

  const settle = useCallback(
    (direction: -1 | 1) => {
      haptic.tick();
      onShift(direction);
    },
    [onShift]
  );

  const slideTo = useCallback(
    (direction: -1 | 1) => {
      x.value = withTiming(-direction * pageWidth.value, { duration: slideMs, easing: easing.standard }, (finished) => {
        if (finished) runOnJS(settle)(direction);
      });
    },
    [pageWidth, settle, slideMs, x]
  );

  useImperativeHandle(ref, () => ({ go: slideTo }), [slideTo]);

  // Before the next paint, so the new middle page never shows next to a strip that is still moved.
  useLayoutEffect(() => {
    x.value = 0;
  }, [pageKey, x]);

  const pan = Gesture.Pan()
    .activeOffsetX([-ACTIVE_OFFSET_X, ACTIVE_OFFSET_X])
    .failOffsetY([-FAIL_OFFSET_Y, FAIL_OFFSET_Y])
    .onUpdate((event) => {
      x.value = Math.max(-pageWidth.value, Math.min(pageWidth.value, event.translationX));
    })
    .onEnd((event) => {
      const direction = swipeDirection(event.translationX, event.velocityX, pageWidth.value);
      if (direction === 0) {
        x.value = withSpring(0, spring);
        return;
      }
      x.value = withTiming(-direction * pageWidth.value, { duration: duration.base, easing: easing.standard }, (finished) => {
        if (finished) runOnJS(settle)(direction);
      });
    });

  const stripStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - pageWidth.value }] }));

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    pageWidth.value = next;
    setWidth(next);
  };

  return (
    <View className={`overflow-hidden ${className ?? ""}`} onLayout={onLayout}>
      {width === 0 ? (
        renderPage(0)
      ) : (
        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.strip, { width: width * OFFSETS.length }, stripStyle]}>
            {OFFSETS.map((offset) => (
              <View key={offset} style={{ width }}>
                {renderPage(offset)}
              </View>
            ))}
          </Animated.View>
        </GestureDetector>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ strip: { flex: 1, flexDirection: "row" } });
