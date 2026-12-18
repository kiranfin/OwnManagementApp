import { ReactNode } from "react";
import { Keyboard, Modal, Pressable, ScrollView, ScrollViewProps, StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardAvoidingView, useKeyboardState } from "react-native-keyboard-controller";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTokens } from "../../theme/useTokens";
import { SheetHeader } from "./sheet/SheetHeader";
import { useSheetMotion } from "./sheet/useSheetMotion";
import { ToastHost } from "./ToastHost";

type BottomSheetProps = {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  maxHeight?: ViewStyle["maxHeight"];
  /** Called after the exit animation, when the user closed the sheet (button, scrim, drag down, back). The parent then sets `visible` to false. */
  onClose: () => void;
  /** Fires once the sheet is completely gone. Use it to do something that must not happen while the sheet still slides out. */
  onClosed?: () => void;
  showHandle?: boolean;
  title?: string;
  visible?: boolean;
};

/** True while the keyboard is open. */
export function useBottomSheetKeyboard() {
  return useKeyboardState((state) => state.isVisible);
}

/**
 * Bottom sheet in its own window that covers the whole screen, system bars included (so no tab bar peeks out below the scrim).
 * The scrim fades while the sheet slides, the handle and title row can be dragged down to close it, the keyboard pushes the
 * content up and the toast stays visible above it. The back button first closes the keyboard, then the sheet.
 * A plain surface continues below the sheet to the end of the screen, so nothing behind it (the tab bar) shows when the sheet
 * is lifted by the keyboard, a drag or the spring of the slide.
 */
export function BottomSheet({ children, contentStyle, maxHeight = "88%", onClose, onClosed, showHandle = true, title, visible = true }: BottomSheetProps) {
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const keyboardVisible = useBottomSheetKeyboard();
  const { close, level, mounted, pan, scrimStyle, sheetStyle } = useSheetMotion({ onClose, onClosed, visible });

  const requestClose = () => {
    if (keyboardVisible) Keyboard.dismiss();
    else close();
  };

  return (
    <Modal animationType="none" navigationBarTranslucent onRequestClose={requestClose} statusBarTranslucent transparent visible={mounted}>
      <GestureHandlerRootView style={styles.root}>
        <KeyboardAvoidingView behavior="padding" style={styles.root}>
          <Pressable accessibilityLabel="Schließen" onPress={requestClose} style={StyleSheet.absoluteFill}>
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: tokens.scrim }, scrimStyle]} />
          </Pressable>
          <Animated.View style={sheetStyle}>
            <View className="w-full self-center overflow-hidden rounded-t-lg bg-surface" style={[{ maxHeight, paddingBottom: insets.bottom }, contentStyle]}>
              <SheetHeader onClose={close} pan={pan} showHandle={showHandle} title={title} />
              {children}
            </View>
            <View className="absolute inset-x-0 bg-surface" pointerEvents="none" style={{ height: windowHeight, top: "100%" }} />
          </Animated.View>
        </KeyboardAvoidingView>
        <ToastHost level={level} />
      </GestureHandlerRootView>
    </Modal>
  );
}

/** ScrollView for sheet content: taps on buttons work while the keyboard is open. The keyboard itself is handled by the sheet. */
export function BottomSheetScrollView({ keyboardShouldPersistTaps = "handled", showsVerticalScrollIndicator = false, ...props }: ScrollViewProps) {
  return <ScrollView {...props} keyboardShouldPersistTaps={keyboardShouldPersistTaps} showsVerticalScrollIndicator={showsVerticalScrollIndicator} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" }
});
