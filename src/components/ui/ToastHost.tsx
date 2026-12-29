import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useKeyboardState, useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useRestCommit } from "../../hooks/useRestCommit";
import { ActiveToast, hideToast, useToastStore } from "../../store/toast.store";
import { duration, easing, spring } from "../../theme/motion";
import { swipeDirection } from "../../utils/swipeCommit";
import { ToastCard } from "./ToastCard";
import { TOAST_PLACEMENT } from "./windowFit";

/** Gap between the toast and whatever it sits above (tab bar, keyboard, screen edge). */
const GAP = 16;
/** The toast rises this far while it fades in. */
const RISE = 16;
/** It starts this much smaller and grows to full size. */
const ENTER_SCALE = 0.94;
/** A replacement gives a short nudge, so the new text does not look like a silent swap. */
const BUMP_SCALE = 0.97;
const ACTIVE_OFFSET_X = 10;

/**
 * Draws the toast of the app. The root has one host and every open dialog another one (`dialogId`): a dialog is a native window
 * above the root, "Rückgängig" would lie behind its scrim. Only the topmost layer shows the toast.
 */
export function ToastHost({ dialogId }: { dialogId?: string }) {
  const onTop = useToastStore((state) => state.dialogs[state.dialogs.length - 1] === dialogId);
  return onTop ? <ToastLayer /> : null;
}

function ToastLayer() {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const toast = useToastStore((state) => state.toast);
  const tabBarHeight = useToastStore((state) => state.tabBarHeight);
  const keyboard = useReanimatedKeyboardAnimation();
  const keyboardVisible = useKeyboardState((state) => state.isVisible);
  // The toast rises from the bottom edge and moves with the keyboard, its button needs the commit at every new place.
  const { restId, settle } = useRestCommit();
  const [shown, setShown] = useState<ActiveToast | null>(toast);
  const visible = useSharedValue(0);
  const scale = useSharedValue(1);
  const dragX = useSharedValue(0);
  const width = useSharedValue(0);
  const lastId = useRef<number | null>(null);
  // The tab bar's height already contains the bottom inset.
  const restingOffset = (tabBarHeight > 0 ? tabBarHeight : insets.bottom) + GAP;

  // Runs on the JS thread. The animation callbacks below are worklets on the UI thread, where the store does not exist,
  // so they may only call these functions (through runOnJS) and never read the store themselves.
  const showCurrent = useCallback(() => setShown(useToastStore.getState().toast), []);
  const dismiss = useCallback(() => hideToast(), []);

  useEffect(() => {
    if (toast) {
      const replacing = lastId.current !== null && lastId.current !== toast.id && visible.value > 0;
      lastId.current = toast.id;
      setShown(toast);
      dragX.value = 0;
      if (replacing && !reducedMotion) scale.value = withSequence(withTiming(BUMP_SCALE, { duration: duration.fast / 2 }), withSpring(1, spring));
      visible.value = withTiming(1, { duration: reducedMotion ? 0 : duration.base, easing: easing.standard }, (finished) => {
        if (finished) runOnJS(settle)();
      });
      return;
    }
    lastId.current = null;
    // The toast is gone: fade out first, then drop its content so the next one starts fresh.
    visible.value = withTiming(0, { duration: reducedMotion ? 0 : duration.fast, easing: easing.exit }, (finished) => {
      if (finished) runOnJS(showCurrent)();
    });
  }, [dragX, reducedMotion, scale, settle, showCurrent, toast, visible]);

  const swipe = Gesture.Pan()
    .activeOffsetX([-ACTIVE_OFFSET_X, ACTIVE_OFFSET_X])
    .onUpdate((event) => {
      dragX.value = event.translationX;
    })
    .onEnd((event) => {
      const direction = swipeDirection(event.translationX, event.velocityX, width.value);
      if (direction === 0) {
        dragX.value = withSpring(0, spring, (finished) => {
          if (finished) runOnJS(settle)();
        });
        return;
      }
      // Off to the side the finger went, then the store forgets the toast.
      dragX.value = withTiming(-direction * width.value, { duration: duration.fast, easing: easing.exit }, (finished) => {
        if (finished) runOnJS(dismiss)();
      });
    });

  const style = useAnimatedStyle(() => {
    const dragFade = width.value > 0 ? 1 - Math.min(1, Math.abs(dragX.value) / width.value) : 1;
    return {
      opacity: visible.value * dragFade,
      transform: [
        // Resting place above the tab bar, lifted to sit above the keyboard while it is open (its height is negative).
        { translateY: -interpolate(keyboard.progress.value, [0, 1], [restingOffset, GAP]) + keyboard.height.value },
        { translateY: reducedMotion ? 0 : interpolate(visible.value, [0, 1], [RISE, 0]) },
        { translateX: dragX.value },
        { scale: scale.value * (reducedMotion ? 1 : interpolate(visible.value, [0, 1], [ENTER_SCALE, 1])) }
      ]
    };
  });

  const content = toast ?? shown;
  if (!content) return null;

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View
        accessibilityLiveRegion="polite"
        nativeID={`${restId}-${keyboardVisible}-${restingOffset}`}
        onLayout={(event) => (width.value = event.nativeEvent.layout.width)}
        pointerEvents="box-none"
        style={[styles.host, style]}
      >
        <ToastCard
          onAction={() => {
            content.onAction?.();
            hideToast();
          }}
          toast={content}
        />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  host: { bottom: 0, position: "absolute", ...TOAST_PLACEMENT }
});
