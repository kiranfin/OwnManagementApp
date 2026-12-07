import { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { twMerge } from "tailwind-merge";

type DialogProps = {
  children: ReactNode;
  /** Classes merged into the card, e.g. another width or a max height. Default is 88% wide. */
  className?: string;
  onClose: () => void;
  /** Fires once the dialog is fully dismissed (iOS needs this before another modal can open). */
  onDismiss?: () => void;
  visible: boolean;
};

/**
 * Centered card on a scrim for pickers and short confirmations (date, time, day popup).
 * Radius 24, surface with hairline edge, no shadow. The root is a gesture root, because modals
 * render outside the app's root and swipes would not work on Android otherwise.
 */
export function Dialog({ children, className, onClose, onDismiss, visible }: DialogProps) {
  return (
    <Modal animationType="fade" onDismiss={onDismiss} onRequestClose={onClose} transparent visible={visible}>
      <GestureHandlerRootView className="flex-1">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1 items-center justify-center">
          <Pressable accessibilityLabel="Schließen" className="absolute inset-0 bg-scrim" onPress={onClose} />
          <View className={twMerge("w-[88%] gap-3 rounded-lg border border-line bg-surface p-4", className)}>{children}</View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}
