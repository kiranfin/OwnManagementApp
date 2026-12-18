import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { ActiveToast, hideToast, useToastStore } from "../../store/toast.store";
import { duration, easing } from "../../theme/motion";
import { useTokens } from "../../theme/useTokens";
import { Text } from "./Text";

/** Gap between the toast and whatever it sits above (tab bar, keyboard, screen edge). */
const GAP = 16;
const RISE = 12;

type ToastHostProps = {
  /** 0 for the one in the app root, the level of the sheet for a host inside a sheet. Only the topmost host draws. */
  level?: number;
};

/**
 * Draws the toast of `toast.store`. One host sits in the app root; every `BottomSheet` renders another inside its own window,
 * because a sheet is a native window above the root. Only the host of the topmost window draws, so the toast is always visible
 * and never twice. It rises 12 px while it fades in, a replacement changes the text in place, and it sits above the tab bar and
 * the keyboard.
 */
export function ToastHost({ level = 0 }: ToastHostProps) {
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const toast = useToastStore((state) => state.toast);
  const active = useToastStore((state) => state.sheetDepth === level);
  const tabBarHeight = useToastStore((state) => state.tabBarHeight);
  const keyboard = useReanimatedKeyboardAnimation();
  const [shown, setShown] = useState<ActiveToast | null>(toast);
  const visible = useSharedValue(0);
  // A sheet has no tab bar below it. The tab bar's height already contains the bottom inset.
  const restingOffset = (level === 0 && tabBarHeight > 0 ? tabBarHeight : insets.bottom) + GAP;

  // Runs on the JS thread. The animation callback below is a worklet on the UI thread, where the store does not exist,
  // so it may only call this function (through runOnJS) and never read the store itself.
  const showCurrent = useCallback(() => setShown(useToastStore.getState().toast), []);

  useEffect(() => {
    const fade = reducedMotion ? 0 : duration.base;
    if (toast) {
      setShown(toast);
      visible.value = withTiming(1, { duration: fade, easing: easing.standard });
      return;
    }
    // The toast is gone: fade out first, then drop its content so the next one starts fresh.
    visible.value = withTiming(0, { duration: reducedMotion ? 0 : duration.fast, easing: easing.exit }, (finished) => {
      if (finished) runOnJS(showCurrent)();
    });
  }, [reducedMotion, showCurrent, toast, visible]);

  const style = useAnimatedStyle(() => ({
    opacity: visible.value,
    transform: [
      // Resting place above the tab bar, lifted to sit above the keyboard while it is open (its height is negative).
      { translateY: -interpolate(keyboard.progress.value, [0, 1], [restingOffset, GAP]) + keyboard.height.value },
      { translateY: reducedMotion ? 0 : interpolate(visible.value, [0, 1], [RISE, 0]) }
    ]
  }));

  const content = toast ?? shown;
  if (!active || !content) return null;
  const { actionIcon: ActionIcon, actionLabel, onAction } = content;

  return (
    <Animated.View accessibilityLiveRegion="polite" pointerEvents="box-none" style={[styles.host, style]}>
      <View className="min-h-[52px] flex-row items-center gap-2 rounded-md bg-ink pl-4 pr-1 shadow-lg">
        <Text className="flex-1 text-paper" numberOfLines={2} variant="body">
          {content.text}
        </Text>
        {actionLabel && onAction ? (
          <Pressable
            accessibilityRole="button"
            className="min-h-11 flex-row items-center gap-1.5 px-3 active:opacity-70"
            hitSlop={4}
            onPress={() => {
              onAction();
              hideToast();
            }}
          >
            {ActionIcon ? <ActionIcon color={tokens.paper} size={16} /> : null}
            <Text className="text-paper" variant="label">
              {actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: { bottom: 0, left: GAP, position: "absolute", right: GAP }
});
