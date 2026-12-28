import { useLayoutEffect, useId, useEffect } from "react";
import { Pressable, ScrollView, ScrollViewProps, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { NARROW_WIDTH, PANEL_WIDTH } from "../../desktop/shell.store";
import { useSheetHostStore } from "../../store/sheetHost.store";
import { useTokens } from "../../theme/useTokens";
import { X } from "./icons";
import { IconButton } from "./IconButton";
import type { BottomSheetProps } from "./sheet/sheetProps";
import { useDesktopSheet } from "./sheet/useDesktopSheet";
import { useSheetMotion } from "./sheet/useSheetMotion";
import { Text } from "./Text";

const DIALOG_WIDTH = 520;
/** The dialog starts a little smaller and lower and grows into place while it fades in. */
const START_SCALE = 0.97;
const START_OFFSET = 8;

/** Title row, or only a close button when the content brings neither. */
function Header({ onClose, ownClose, title }: { onClose: () => void; ownClose: boolean; title?: string }) {
  if (!title && ownClose) return <View className="h-4" />;

  return (
    <View className={`flex-row items-center justify-between gap-3 pl-5 pr-3 pt-3 ${title ? "pb-3" : ""}`}>
      <View className="min-w-0 flex-1">{title ? <Text variant="h3">{title}</Text> : null}</View>
      <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} size={18} tone="sunken" />
    </View>
  );
}

/**
 * The sheets of the Windows app: a dialog in the middle of the window, or for details a panel on the right. Like on the phone
 * it renders nothing where it is declared and hands its layer to `SheetHost`. A click beside it or Esc closes it.
 */
export function BottomSheet({ beside = false, children, contentStyle, desktop = "dialog", maxHeight = "88%", onClose, onClosed, ownClose = false, title, visible = true }: BottomSheetProps) {
  const layerId = useId();
  const tokens = useTokens();
  const narrow = useWindowDimensions().width < NARROW_WIDTH;
  const panel = desktop === "panel";
  const { close, mounted, open, scrimStyle } = useSheetMotion({ onClose, onClosed, visible });
  const sheetId = useDesktopSheet({ close, kind: panel ? "panel" : "modal", open: mounted && visible });

  const dialogStyle = useAnimatedStyle(() => ({
    opacity: open.value,
    transform: [{ translateY: (1 - open.value) * START_OFFSET }, { scale: START_SCALE + (1 - START_SCALE) * open.value }]
  }));
  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - open.value) * PANEL_WIDTH }] }));

  // Runs after every render on purpose: the layer holds the current children and callbacks. The host is not a parent of this
  // component, so updating the store never renders it again.
  useLayoutEffect(() => {
    const { removeLayer, setLayer } = useSheetHostStore.getState();
    if (!mounted) {
      removeLayer(layerId);
      return;
    }

    const content = (
      <>
        <Header onClose={close} ownClose={ownClose} title={title} />
        {children}
      </>
    );

    setLayer(
      layerId,
      <View pointerEvents={visible ? "box-none" : "none"} style={panel ? styles.panelRoot : styles.dialogRoot}>
        {/* Beside a panel the page stays as it is, only the click that leaves the panel is caught. */}
        {panel && beside ? null : (
          <Pressable accessibilityLabel="Schließen" focusable={false} onPress={close} style={StyleSheet.absoluteFill}>
            {panel ? null : <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: tokens.scrim }, scrimStyle]} />}
          </Pressable>
        )}
        {panel ? (
          <Animated.View style={[styles.panel, panelStyle]}>
            <View className={`flex-1 overflow-hidden border-l border-line bg-surface outline-none ${narrow ? "shadow-lg" : ""}`} nativeID={sheetId} role="complementary" style={contentStyle} tabIndex={-1}>
              {content}
            </View>
          </Animated.View>
        ) : (
          <Animated.View style={[styles.dialog, { maxHeight }, dialogStyle]}>
            <View accessibilityViewIsModal className="shrink overflow-hidden rounded-md border border-line bg-surface outline-none shadow-lg" nativeID={sheetId} role="dialog" style={contentStyle} tabIndex={-1}>
              {content}
            </View>
          </Animated.View>
        )}
      </View>
    );
  });

  useEffect(() => () => useSheetHostStore.getState().removeLayer(layerId), [layerId]);

  return null;
}

/** ScrollView for sheet content, with a scrollbar so a mouse finds what is below. */
export function BottomSheetScrollView({ keyboardShouldPersistTaps = "handled", ...props }: ScrollViewProps) {
  return <ScrollView {...props} keyboardShouldPersistTaps={keyboardShouldPersistTaps} />;
}

const styles = StyleSheet.create({
  dialog: { maxWidth: "92%", width: DIALOG_WIDTH },
  dialogRoot: { alignItems: "center", flex: 1, justifyContent: "center" },
  panel: { bottom: 0, position: "absolute", right: 0, top: 0, width: PANEL_WIDTH },
  panelRoot: { flex: 1 }
});
