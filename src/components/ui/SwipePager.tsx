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
  /**
   * Pages stretch to the pager's own height (set it with `className`, e.g. "flex-1"). Without it the pager is as tall as its
   * tallest page.
   */
  fill?: boolean;
  /** Called after the slide, the parent moves its state by one page. */
  onShift: (direction: -1 | 1) => void;
  ref?: Ref<SwipePagerHandle>;
  /**
   * Content of the page before (-1), the shown one (0) and the next (1). After a swipe the page that slid in keeps its
   * element and is called with offset 0, so it must look the same: memoize pages on what they show, not on the offset.
   */
  renderPage: (offset: PageOffset) => ReactNode;
};

const OFFSETS: PageOffset[] = [-1, 0, 1];

/**
 * Swipe between pages (months, weeks): the neighbours sit beside the shown page, so the finger drags real content.
 * A short drag snaps back, a long one or a quick flick slides on and calls `onShift`. Vertical scrolling stays with the parent.
 *
 * Every page has a fixed slot on an endless strip (slot n sits at n page widths). A swipe moves the strip by one slot and
 * stays there: nothing jumps back after the slide and the page on screen is never mounted again, only the new neighbour is
 * built (off screen). That is what keeps the calendars from flickering after a swipe.
 */
export function SwipePager({ className, fill = false, onShift, ref, renderPage }: SwipePagerProps) {
  const [width, setWidth] = useState(0);
  const [heights, setHeights] = useState<Record<number, number>>({});
  /** Slot of the page on screen, as React knows it. */
  const [base, setBase] = useState(0);
  /** Slot of the page on screen on the UI thread; it moves at the end of the slide, before React has caught up. */
  const shown = useSharedValue(0);
  /** True from the end of a slide until React rendered the new neighbours, a drag in between has nothing to show. */
  const busy = useSharedValue(false);
  const x = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const pageWidth = useSharedValue(0);
  const reducedMotion = useReducedMotion();
  const slideMs = reducedMotion ? 0 : duration.base;

  const settle = useCallback(
    (direction: -1 | 1) => {
      haptic.tick();
      setBase((current) => current + direction);
      onShift(direction);
    },
    [onShift]
  );

  useLayoutEffect(() => {
    busy.value = false;
  }, [base, busy]);

  /** Slides the strip one slot on and reports it once it arrived. Runs on either thread (arrows on JS, swipes on the UI thread). */
  const slide = useCallback(
    (direction: -1 | 1) => {
      "worklet";
      busy.value = true;
      const target = shown.value + direction;
      x.value = withTiming(-target * pageWidth.value, { duration: slideMs, easing: easing.standard }, (finished) => {
        if (!finished) return;
        shown.value = target;
        runOnJS(settle)(direction);
      });
    },
    [busy, pageWidth, settle, shown, slideMs, x]
  );

  const slideTo = useCallback(
    (direction: -1 | 1) => {
      if (busy.value || pageWidth.value === 0) return;
      slide(direction);
    },
    [busy, pageWidth, slide]
  );

  useImperativeHandle(ref, () => ({ go: slideTo }), [slideTo]);

  const pan = Gesture.Pan()
    .activeOffsetX([-ACTIVE_OFFSET_X, ACTIVE_OFFSET_X])
    .failOffsetY([-FAIL_OFFSET_Y, FAIL_OFFSET_Y])
    .onStart(() => {
      dragStart.value = x.value;
    })
    .onUpdate((event) => {
      if (busy.value) return;
      const rest = -shown.value * pageWidth.value;
      x.value = Math.max(rest - pageWidth.value, Math.min(rest + pageWidth.value, dragStart.value + event.translationX));
    })
    .onEnd((event) => {
      const rest = -shown.value * pageWidth.value;
      const direction = busy.value ? 0 : swipeDirection(x.value - rest, event.velocityX, pageWidth.value);
      if (direction === 0) {
        x.value = withSpring(rest, spring);
        return;
      }
      slide(direction);
    });

  const stripStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  const onLayout = (event: LayoutChangeEvent) => {
    const { height, width: next } = event.nativeEvent.layout;
    if (next === pageWidth.value) return;
    // The first measure still has the page in the normal flow: keep its height, so the pager does not collapse for a frame
    // until the pages on the strip measured themselves.
    if (pageWidth.value === 0 && !fill) setHeights({ [base]: height });
    pageWidth.value = next;
    x.value = -shown.value * next;
    setWidth(next);
  };

  const onPageLayout = (slot: number) => (event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    setHeights((current) => (current[slot] === height ? current : { ...current, [slot]: height }));
  };

  if (width === 0) {
    return (
      <View className={`overflow-hidden ${className ?? ""}`} onLayout={onLayout}>
        {renderPage(0)}
      </View>
    );
  }

  const tallest = Math.max(0, ...OFFSETS.map((offset) => heights[base + offset] ?? 0));

  return (
    <View className={`overflow-hidden ${className ?? ""}`} onLayout={onLayout} style={fill ? undefined : { height: tallest }}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[StyleSheet.absoluteFill, stripStyle]}>
          {OFFSETS.map((offset) => {
            const slot = base + offset;
            return (
              <View key={slot} onLayout={fill ? undefined : onPageLayout(slot)} style={[styles.page, { left: slot * width, width }, fill && styles.fill]}>
                {renderPage(offset)}
              </View>
            );
          })}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { bottom: 0 },
  page: { position: "absolute", top: 0 }
});
