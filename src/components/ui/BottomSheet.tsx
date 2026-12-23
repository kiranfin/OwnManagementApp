import { ReactNode, useEffect, useId, useLayoutEffect, useRef } from "react";
import { BackHandler, Keyboard, Pressable, ScrollView, ScrollViewProps, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { KeyboardAvoidingView, useKeyboardState } from "react-native-keyboard-controller";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSheetHostStore } from "../../store/sheetHost.store";
import { useTokens } from "../../theme/useTokens";
import { SheetHeader } from "./sheet/SheetHeader";
import { useSheetMotion } from "./sheet/useSheetMotion";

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

/**
 * Bottom sheet that covers the whole screen, tab bar included. It renders nothing where it is declared: its layer is handed to
 * `SheetHost` in the app root, so it always reaches the bottom edge of the screen. The scrim fades while the sheet slides, the
 * handle and title row can be dragged down to close it, the keyboard pushes the content up and the root toast stays on top.
 * The back button first closes the keyboard, then the sheet.
 */
export function BottomSheet({ children, contentStyle, maxHeight = "88%", onClose, onClosed, showHandle = true, title, visible = true }: BottomSheetProps) {
  const id = useId();
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardState((state) => state.isVisible);
  const { close, mounted, pan, restId, scrimStyle, sheetStyle } = useSheetMotion({ onClose, onClosed, visible });

  const requestClose = () => {
    if (keyboardVisible) Keyboard.dismiss();
    else close();
  };

  // The newest `requestClose` is read at the moment of the back press, so the listener is added once per open sheet.
  const latestRequestClose = useRef(requestClose);
  latestRequestClose.current = requestClose;
  useEffect(() => {
    if (!mounted) return undefined;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      latestRequestClose.current();
      return true;
    });

    return () => subscription.remove();
  }, [latestRequestClose, mounted]);

  // Runs after every render on purpose: the layer holds the current children and callbacks. The host is not a parent of this
  // component, so updating the store never renders it again.
  useLayoutEffect(() => {
    const { removeLayer, setLayer } = useSheetHostStore.getState();
    if (!mounted) {
      removeLayer(id);
      return;
    }
    setLayer(
      id,
      // While the sheet slides out it takes no touches: a second tap must not save twice, and the screen below is usable at once.
      <KeyboardAvoidingView behavior="padding" pointerEvents={visible ? "auto" : "none"} style={styles.root}>
        <Pressable accessibilityLabel="Schließen" onPress={requestClose} style={StyleSheet.absoluteFill}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: tokens.scrim }, scrimStyle]} />
        </Pressable>
        {/* The height limit sits on this wrapper, whose parent has a fixed height. On the panel inside, Yoga resolved the
            percentage against the wrapper's own height and left that share empty below every tall sheet. */}
        <Animated.View style={[{ maxHeight }, sheetStyle]}>
          <View
            accessibilityViewIsModal
            className="w-full self-center overflow-hidden rounded-t-lg bg-surface"
            nativeID={restId}
            style={[styles.panel, { paddingBottom: insets.bottom }, contentStyle]}
          >
            <SheetHeader onClose={close} pan={pan} showHandle={showHandle} title={title} />
            {children}
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    );
  });

  useEffect(() => () => useSheetHostStore.getState().removeLayer(id), [id]);

  return null;
}

/** ScrollView for sheet content: taps on buttons work while the keyboard is open. The keyboard itself is handled by the sheet. */
export function BottomSheetScrollView({ keyboardShouldPersistTaps = "handled", showsVerticalScrollIndicator = false, ...props }: ScrollViewProps) {
  return <ScrollView {...props} keyboardShouldPersistTaps={keyboardShouldPersistTaps} showsVerticalScrollIndicator={showsVerticalScrollIndicator} />;
}

const styles = StyleSheet.create({
  /** Lets the panel shrink to the wrapper's height limit, so its scroll view scrolls instead of overflowing. */
  panel: { flexShrink: 1 },
  root: { flex: 1, justifyContent: "flex-end" }
});
