import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle
} from "react-native";
import { X } from "./icons";
import { useTokens } from "../../theme/useTokens";
import { Text } from "./Text";

type BottomSheetProps = {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  maxHeight?: ViewStyle["maxHeight"];
  onClose: () => void;
  showHandle?: boolean;
  title?: string;
  visible?: boolean;
};

type BottomSheetScrollViewProps = ScrollViewProps & {
  keyboardPaddingBottom?: number;
};

const BottomSheetKeyboardContext = createContext(false);

export function useBottomSheetKeyboard() {
  return useContext(BottomSheetKeyboardContext);
}

export function BottomSheet({
  children,
  contentStyle,
  maxHeight = "88%",
  onClose,
  showHandle = true,
  title,
  visible = true
}: BottomSheetProps) {
  const tokens = useTokens();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const handleRequestClose = () => {
    if (keyboardVisible) {
      Keyboard.dismiss();
      return;
    }

    onClose();
  };

  return (
    <Modal animationType="slide" onRequestClose={handleRequestClose} transparent visible={visible}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalRoot}>
        <Pressable accessibilityLabel="Schließen" onPress={handleRequestClose} style={[styles.backdrop, { backgroundColor: tokens.scrim }]} />
        <View className="w-full self-center overflow-hidden rounded-t-lg bg-surface" style={[{ maxHeight }, contentStyle]}>
          {showHandle ? (
            <View className="items-center pb-1 pt-3">
              <View className="h-[5px] w-9 rounded-full bg-line-strong opacity-50" />
            </View>
          ) : null}
          {title ? (
            <View className="flex-row items-center justify-between px-5 pb-4">
              <Text variant="h3">{title}</Text>
              <Pressable accessibilityLabel="Schließen" accessibilityRole="button" className="size-11 items-center justify-center rounded-full bg-surface-sunken" hitSlop={6} onPress={onClose}>
                <X color={tokens.inkSoft} size={18} />
              </Pressable>
            </View>
          ) : null}
          <BottomSheetKeyboardContext.Provider value={keyboardVisible}>{children}</BottomSheetKeyboardContext.Provider>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function BottomSheetScrollView({
  contentContainerStyle,
  keyboardPaddingBottom = 120,
  keyboardShouldPersistTaps = "handled",
  showsVerticalScrollIndicator = false,
  ...props
}: BottomSheetScrollViewProps) {
  const keyboardVisible = useBottomSheetKeyboard();

  return (
    <ScrollView
      {...props}
      contentContainerStyle={[contentContainerStyle, keyboardVisible && { paddingBottom: keyboardPaddingBottom }]}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
    />
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end"
  }
});
