import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useWindowDimensions } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { useToastStore } from "../../../store/toast.store";
import { duration, easing, spring } from "../../../theme/motion";
import { haptic } from "../../../utils/haptics";

/** Dragging the sheet further than this (px) closes it on release. */
export const CLOSE_DISTANCE = 120;
/** A flick faster than this (px/s) closes it even when it was not dragged far. */
export const CLOSE_VELOCITY = 900;
/** Dragging upwards moves the sheet only this fraction of the finger, like a rubber band. */
const RUBBER_BAND = 0.15;
/** Level of a host that is not registered yet. No toast host ever has it, so none draws. */
const NO_LEVEL = -1;

type SheetMotionOptions = {
  onClose: () => void;
  /** Fires once the sheet is fully gone (after the exit animation). */
  onClosed?: () => void;
  visible: boolean;
};

/** Whether a release at `translation` px with `velocity` px/s closes the sheet. */
export function shouldCloseSheet(translation: number, velocity: number) {
  "worklet";
  return translation > CLOSE_DISTANCE || velocity > CLOSE_VELOCITY;
}

/**
 * Everything a bottom sheet needs to move: the slide in and out, the scrim that fades on its own, the drag on the handle and
 * the mounting. `visible` stays controlled by the parent: the modal is only mounted while the sheet is open or leaving, a close
 * request plays the exit animation first and only then calls `onClose`.
 */
export function useSheetMotion({ onClose, onClosed, visible }: SheetMotionOptions) {
  const reducedMotion = useReducedMotion();
  const { height: windowHeight } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const [level, setLevel] = useState(NO_LEVEL);
  const open = useSharedValue(0);
  const dragY = useSharedValue(0);
  const crossed = useSharedValue(false);
  const isOpen = useRef(visible);
  const closing = useRef(false);
  const callbacks = useRef({ onClose, onClosed });
  callbacks.current = { onClose, onClosed };

  const finish = useCallback((notifyParent: boolean) => {
    closing.current = false;
    isOpen.current = false;
    setMounted(false);
    if (notifyParent) callbacks.current.onClose();
    callbacks.current.onClosed?.();
  }, []);

  const animateOut = useCallback(
    (notifyParent: boolean) => {
      if (closing.current) return;
      closing.current = true;
      open.value = withTiming(0, { duration: reducedMotion ? 0 : duration.base, easing: easing.exit }, (finished) => {
        if (finished) runOnJS(finish)(notifyParent);
      });
    },
    [finish, open, reducedMotion]
  );

  // The drag gesture is a worklet: it calls this JS function through runOnJS instead of reaching into the `haptic` object.
  const tick = useCallback(() => haptic.tick(), []);

  /** Plays the exit animation, then tells the parent to close. */
  const close = useCallback(() => animateOut(true), [animateOut]);

  // The parent flips `visible`: mount on open (the slide starts in `slideIn`, once the window is there), leave on close.
  useEffect(() => {
    if (visible) {
      closing.current = false;
      isOpen.current = true;
      dragY.value = 0;
      setMounted(true);
    } else if (isOpen.current) {
      animateOut(false);
    }
  }, [animateOut, dragY, visible]);

  // Every open sheet registers itself so only the toast host of the topmost window draws the toast.
  useEffect(() => {
    if (!mounted) return undefined;
    setLevel(useToastStore.getState().openSheet());

    return () => {
      useToastStore.getState().closeSheet();
      setLevel(NO_LEVEL);
    };
  }, [mounted]);

  /** Called by the modal once its window is on screen. */
  const slideIn = useCallback(() => {
    open.value = withTiming(1, { duration: reducedMotion ? 0 : duration.slow, easing: easing.standard });
  }, [open, reducedMotion]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - open.value) * windowHeight + dragY.value }] }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: open.value * (1 - Math.min(Math.max(dragY.value / windowHeight, 0), 1)) }));

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .onUpdate((event) => {
          dragY.value = event.translationY > 0 ? event.translationY : event.translationY * RUBBER_BAND;
          const past = event.translationY > CLOSE_DISTANCE;
          if (past !== crossed.value) {
            crossed.value = past;
            if (past) runOnJS(tick)();
          }
        })
        .onEnd((event) => {
          crossed.value = false;
          if (shouldCloseSheet(event.translationY, event.velocityY)) runOnJS(close)();
          else dragY.value = withSpring(0, spring);
        }),
    [close, crossed, dragY, tick]
  );

  return { close, level, mounted, pan, scrimStyle, sheetStyle, slideIn };
}
