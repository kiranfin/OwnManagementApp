import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { ActiveToast, ToastTone } from "../../store/toast.store";
import { easing } from "../../theme/motion";
import { Tokens } from "../../theme/palette";
import { useTokens } from "../../theme/useTokens";
import { AlertCircle, CheckCircle2, IconComponent, Info, Trash2 } from "./icons";
import { Text } from "./Text";

type ToneLook = { disc: string; icon: IconComponent; iconColor: (tokens: Tokens) => string };

/** Icon and colors per tone: the tone shows in a small soft disc, the card itself stays calm. */
const TONES: Record<ToastTone, ToneLook> = {
  deleted: { disc: "bg-surface-sunken", icon: Trash2, iconColor: (tokens) => tokens.inkSoft },
  error: { disc: "bg-danger-soft", icon: AlertCircle, iconColor: (tokens) => tokens.dangerText },
  info: { disc: "bg-accent-soft", icon: Info, iconColor: (tokens) => tokens.accentText },
  success: { disc: "bg-success-soft", icon: CheckCircle2, iconColor: (tokens) => tokens.successText }
};

type ToastCardProps = {
  onAction: () => void;
  toast: ActiveToast;
};

/**
 * The look of a toast: a raised card with a tone icon, the text and at most one action as a soft pill. A toast with an action
 * (an undo) shows its remaining time as a thin bar along the bottom edge.
 */
export function ToastCard({ onAction, toast }: ToastCardProps) {
  const tokens = useTokens();
  const look = TONES[toast.tone ?? "info"];
  const Icon = toast.icon ?? look.icon;
  const ActionIcon = toast.actionIcon;
  const hasAction = Boolean(toast.actionLabel && toast.onAction);

  return (
    <View className="overflow-hidden rounded-md border border-line bg-surface shadow-lg">
      <View className="min-h-[60px] flex-row items-center gap-3 py-2.5 pl-3 pr-2">
        <View className={`size-9 items-center justify-center rounded-full ${look.disc}`}>
          <Icon color={look.iconColor(tokens)} size={18} />
        </View>
        <Text className="min-w-0 flex-1" numberOfLines={2} variant="body">
          {toast.text}
        </Text>
        {hasAction ? (
          <Pressable accessibilityRole="button" className="h-9 flex-row items-center gap-1.5 rounded-full bg-accent-soft px-3.5 active:opacity-70" hitSlop={6} onPress={onAction}>
            {ActionIcon ? <ActionIcon color={tokens.accentText} size={15} /> : null}
            <Text className="text-accent-text" variant="labelS">
              {toast.actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {hasAction ? <Countdown durationMs={toast.durationMs} expiresAt={toast.expiresAt} /> : null}
    </View>
  );
}

/** Thin accent bar that runs empty over the toast's lifetime, so an undo window is visible. Restarts for every new toast. */
function Countdown({ durationMs, expiresAt }: { durationMs: number; expiresAt: number }) {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const left = useSharedValue(1);

  useEffect(() => {
    // Less than the full time when the toast moved into or out of a dialog.
    const remainingMs = Math.min(durationMs, Math.max(0, expiresAt - Date.now()));
    left.value = remainingMs / durationMs;
    if (!reducedMotion) left.value = withTiming(0, { duration: remainingMs, easing: easing.linear });
    return () => cancelAnimation(left);
  }, [durationMs, expiresAt, left, reducedMotion]);

  const style = useAnimatedStyle(() => ({ width: `${left.value * 100}%` }));
  return <Animated.View style={[styles.countdown, { backgroundColor: tokens.accent }, style]} />;
}

const styles = StyleSheet.create({
  countdown: { bottom: 0, height: 2, left: 0, position: "absolute" }
});
