import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Copy, LucideIcon, Minus, Square, X } from "../components/ui/icons";
import { Text } from "../components/ui/Text";
import { useTokens } from "../theme/useTokens";

export const TITLE_BAR_HEIGHT = 48;
const BUTTON_WIDTH = 46;
/** Windows draws its close button in this red with a white cross, in light and dark. */
const CLOSE_HOVER = { background: "#C42B1C", icon: "#FFFFFF" };

function report(error: unknown) {
  console.warn("Fensteraktion fehlgeschlagen", error);
}

function useMaximized() {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    const appWindow = getCurrentWindow();
    const read = () => void appWindow.isMaximized().then(setMaximized).catch(report);
    read();
    const listening = appWindow.onResized(read);

    return () => {
      listening.then((stop) => stop()).catch(report);
    };
  }, []);

  return maximized;
}

type WindowButtonProps = { close?: boolean; icon: LucideIcon; label: string; onPress: () => Promise<void> };

function WindowButton({ close = false, icon: Icon, label, onPress }: WindowButtonProps) {
  const tokens = useTokens();
  const [hovered, setHovered] = useState(false);
  const hoverBackground = close ? CLOSE_HOVER.background : tokens.surfaceSunken;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={() => void onPress().catch(report)}
      style={{ alignItems: "center", backgroundColor: hovered ? hoverBackground : "transparent", justifyContent: "center", width: BUTTON_WIDTH }}
    >
      <Icon color={close && hovered ? CLOSE_HOVER.icon : tokens.ink} size={15} strokeWidth={1.5} />
    </Pressable>
  );
}

/**
 * The title bar of the Windows app: the window is dragged by it (a double click maximizes) and it has the three window
 * buttons. It is a plain `div` because Tauri finds the drag area by a `data-` attribute.
 */
export function TitleBar() {
  const tokens = useTokens();
  const maximized = useMaximized();
  const appWindow = getCurrentWindow();

  return (
    <div
      data-tauri-drag-region
      style={{ backgroundColor: tokens.paper, display: "flex", flexShrink: 0, height: TITLE_BAR_HEIGHT, justifyContent: "space-between", userSelect: "none" }}
    >
      {/* Clicks go through the name, so the window can be dragged there too. */}
      <View className="justify-center pl-4" style={{ pointerEvents: "none" }}>
        <Text tone="soft" variant="caption">
          OwnManagement
        </Text>
      </View>
      <View className="flex-row">
        <WindowButton icon={Minus} label="Minimieren" onPress={() => appWindow.minimize()} />
        <WindowButton icon={maximized ? Copy : Square} label={maximized ? "Verkleinern" : "Maximieren"} onPress={() => appWindow.toggleMaximize()} />
        <WindowButton close icon={X} label="Schließen" onPress={() => appWindow.close()} />
      </View>
    </div>
  );
}
