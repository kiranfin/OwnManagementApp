import * as Haptics from "expo-haptics";

/** Fire and forget: a device without a vibrator must never break the tap that triggered the feedback. */
function run(effect: () => Promise<void>) {
  effect().catch((error: unknown) => console.warn("Haptik nicht verfügbar", error));
}

/**
 * Small vibrations for taps and gestures. They follow the system vibration setting, so the app has no switch of its own.
 * tick = a snap (pager, sheet), light = something was completed, medium = something was deleted, error = a change was rolled back.
 */
export const haptic = {
  tick: () => run(() => Haptics.selectionAsync()),
  light: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  error: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error))
};
