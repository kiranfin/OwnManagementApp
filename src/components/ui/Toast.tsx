import { useLayoutEffect, useRef } from "react";
import { Animated, Pressable, View } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useTokens } from "../../theme/useTokens";
import { LucideIcon } from "./icons";
import { Text } from "./Text";

export type ToastValue = {
  /** Changes for every new toast and restarts the timer. */
  id: number;
  text: string;
};

type ToastProps = {
  actionIcon?: LucideIcon;
  /** Label of the one action, e.g. "Rückgängig". Needs `onAction`. */
  actionLabel?: string;
  onAction?: () => void;
  onHide: () => void;
  toast: ToastValue | null;
};

const VISIBLE_MS = 5000;
const FADE_MS = 300;

/** Short dark note at the bottom with one optional action. Hides itself after five seconds. */
export function Toast({ actionIcon: ActionIcon, actionLabel, onAction, onHide, toast }: ToastProps) {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const opacity = useRef(new Animated.Value(0)).current;
  const toastId = toast?.id;
  // The timer must not restart when the parent re-renders with a new callback.
  const hide = useRef(onHide);
  hide.current = onHide;

  // A layout effect resets the opacity before the new toast is painted. After a normal effect the toast showed for one frame
  // at the opacity of the previous one (fully visible), then jumped to 0 and faded in: a flicker on every second toast.
  useLayoutEffect(() => {
    if (toastId === undefined) return;
    opacity.setValue(reducedMotion ? 1 : 0);
    if (!reducedMotion) Animated.timing(opacity, { duration: FADE_MS, toValue: 1, useNativeDriver: true }).start();
    const timer = setTimeout(() => hide.current(), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toastId, opacity, reducedMotion]);

  if (!toast) return null;

  return (
    <Animated.View accessibilityLiveRegion="polite" className="absolute inset-x-0 bottom-4" style={{ opacity }}>
      <View className="min-h-[52px] flex-row items-center gap-2 rounded-md bg-ink pl-4 pr-1 shadow-lg">
        <Text className="flex-1 text-paper" numberOfLines={2} variant="body">
          {toast.text}
        </Text>
        {actionLabel && onAction ? (
          <Pressable accessibilityRole="button" className="min-h-11 flex-row items-center gap-1.5 px-3 active:opacity-60" hitSlop={4} onPress={onAction}>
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
