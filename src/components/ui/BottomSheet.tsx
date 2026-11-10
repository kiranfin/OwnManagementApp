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
  Text,
  View,
  ViewStyle
} from "react-native";
import { X } from "./icons";
import { useThemeColors } from "../../store/theme.store";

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
  const colors = useThemeColors();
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
        <Pressable onPress={handleRequestClose} style={styles.backdrop} />
        <View style={[styles.sheet, { backgroundColor: colors.card, maxHeight }, contentStyle]}>
          {showHandle ? (
            <View style={styles.dragArea}>
              <View style={[styles.dragHandle, { backgroundColor: colors.muted }]} />
            </View>
          ) : null}
          {title ? (
            <View style={styles.header}>
              <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
              <Pressable
                accessibilityLabel="Schließen"
                accessibilityRole="button"
                hitSlop={6}
                onPress={onClose}
                style={[styles.closeButton, { backgroundColor: colors.input }]}
              >
                <X color={colors.textSoft} size={16} />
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
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)"
  },
  closeButton: {
    alignItems: "center",
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  dragArea: {
    alignItems: "center",
    paddingBottom: 4,
    paddingTop: 12
  },
  dragHandle: {
    borderRadius: 2,
    height: 4,
    opacity: 0.3,
    width: 40
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 14,
    paddingHorizontal: 20
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end"
  },
  sheet: {
    alignSelf: "center",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
    width: "100%"
  },
  title: {
    fontSize: 20,
    fontWeight: "700"
  }
});
