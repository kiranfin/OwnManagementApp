import { ReactNode, useCallback, useEffect, useId, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { twMerge } from "tailwind-merge";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { duration, easing } from "../../theme/motion";
import { useToastStore } from "../../store/toast.store";
import { useTokens } from "../../theme/useTokens";
import { ToastHost } from "./ToastHost";
import { DIALOG_WIDTH_CLASS } from "./windowFit";

type DialogProps = {
  children: ReactNode;
  /** Classes merged into the card, e.g. another width or a max height. Default is 88% wide, in the Windows app at most 440px. */
  className?: string;
  onClose: () => void;
  /** Fires once the dialog is fully dismissed (iOS needs this before another modal can open). */
  onDismiss?: () => void;
  visible: boolean;
};

/** The card starts a little smaller and grows to full size while it fades in. */
const START_SCALE = 0.96;

/**
 * Centered card on a scrim for pickers and short confirmations (date, time, day popup).
 * Radius 24, surface with hairline edge, no shadow. The window covers the whole screen (system bars included) and fades on
 * the UI thread. The root is a gesture root, because modals render outside the app's root and swipes would not work on Android otherwise.
 */
export function Dialog({ children, className, onClose, onDismiss, visible }: DialogProps) {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);
  const id = useId();

  const unmount = useCallback(() => {
    setMounted(false);
    onDismiss?.();
  }, [onDismiss]);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      // Starts with the window instead of waiting for its onShow event, which arrives a few frames later on Android and made
      // the popup feel slow. The card is drawn with the running value as soon as the window is there.
      progress.value = withTiming(1, { duration: reducedMotion ? 0 : duration.base, easing: easing.standard });
      return;
    }
    progress.value = withTiming(0, { duration: reducedMotion ? 0 : duration.fast, easing: easing.exit }, (finished) => {
      if (finished) runOnJS(unmount)();
    });
  }, [progress, reducedMotion, unmount, visible]);

  // A toast shown while the dialog is open (a todo deleted in the day popup) is drawn inside it, so its button can be pressed.
  useEffect(() => {
    if (!mounted) return undefined;
    const { addDialog, removeDialog } = useToastStore.getState();
    addDialog(id);
    return () => removeDialog(id);
  }, [id, mounted]);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ scale: interpolate(progress.value, [0, 1], [START_SCALE, 1]) }] }));

  return (
    <Modal animationType="none" navigationBarTranslucent onRequestClose={onClose} statusBarTranslucent transparent visible={mounted}>
      {/* No touches while it fades out, a second tap on a button would run its action twice. */}
      <GestureHandlerRootView pointerEvents={visible ? "auto" : "none"} style={styles.fill}>
        <KeyboardAvoidingView behavior="padding" style={styles.fill}>
          <Pressable accessibilityLabel="Schließen" onPress={onClose} style={StyleSheet.absoluteFill}>
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: tokens.scrim }, scrimStyle]} />
          </Pressable>
          <Animated.View pointerEvents="box-none" style={[styles.center, cardStyle]}>
            <View className={twMerge(DIALOG_WIDTH_CLASS, "gap-3 rounded-lg border border-line bg-surface p-4", className)}>{children}</View>
          </Animated.View>
        </KeyboardAvoidingView>
        <ToastHost dialogId={id} />
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // The card sits in a full size box so percentage widths and max heights of `className` have something to refer to.
  center: { alignItems: "center", flex: 1, justifyContent: "center", width: "100%" },
  fill: { flex: 1 }
});
