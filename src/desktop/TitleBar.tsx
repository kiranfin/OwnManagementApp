import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { ChevronLeft, Copy, LucideIcon, Minus, PanelLeft, RefreshCw, Search, Square, X } from "../components/ui/icons";
import { Text } from "../components/ui/Text";
import { useTokens } from "../theme/useTokens";
import { useShellStore } from "./shell.store";

const TITLE_BAR_HEIGHT = 48;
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

type ToolButtonProps = { disabled?: boolean; icon: LucideIcon; label: string; onPress: () => void; shortcut: string };

function ToolButton({ disabled = false, icon: Icon, label, onPress, shortcut }: ToolButtonProps) {
  const tokens = useTokens();

  return (
    <div title={`${label} (${shortcut})`}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        className={`size-8 items-center justify-center rounded-xs ${disabled ? "opacity-40" : ""}`}
        disabled={disabled}
        onPress={onPress}
      >
        <Icon color={tokens.inkSoft} size={18} />
      </Pressable>
    </div>
  );
}

/** Reloads the page on screen. The phone does this with a pull, a mouse cannot. */
function RefreshButton() {
  const refresh = useShellStore((state) => state.refresh);
  const [running, setRunning] = useState(false);

  const run = () => {
    if (!refresh) return;
    setRunning(true);
    // A failed load is shown by the page itself, the button only has to stop.
    void refresh
      .run()
      .catch(report)
      .finally(() => setRunning(false));
  };

  return <ToolButton disabled={!refresh || running} icon={RefreshCw} label="Aktualisieren" onPress={run} shortcut="Strg R" />;
}

function SearchButton({ onPress }: { onPress: () => void }) {
  const tokens = useTokens();

  return (
    <Pressable accessibilityLabel="Suchen oder Befehl eingeben" accessibilityRole="button" className="h-8 w-full flex-row items-center gap-2 rounded-xs border border-line bg-surface px-2.5" onPress={onPress}>
      <Search color={tokens.inkMuted} size={15} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          Suchen oder Befehl eingeben
        </Text>
      </View>
      <Text tone="muted" variant="caption">
        Strg K
      </Text>
    </Pressable>
  );
}

const COLUMN = { alignItems: "center", display: "flex", minWidth: 0 } as const;

/**
 * The title bar of the Windows app: the window is dragged by it (a double click maximizes), it has the three window buttons
 * and, once signed in, the sidebar switch, back, reload and the search. It is a plain `div` because Tauri finds the drag area
 * by a `data-` attribute, which also has to be on every part that should drag.
 */
export function TitleBar() {
  const tokens = useTokens();
  const chrome = useShellStore((state) => state.chrome);
  const maximized = useMaximized();
  const appWindow = getCurrentWindow();

  return (
    <div
      data-tauri-drag-region
      style={{ backgroundColor: tokens.paper, display: "grid", flexShrink: 0, gap: 12, gridTemplateColumns: "minmax(0, 1fr) minmax(200px, 460px) minmax(0, 1fr)", height: TITLE_BAR_HEIGHT, userSelect: "none" }}
    >
      <div data-tauri-drag-region style={{ ...COLUMN, gap: 4, paddingLeft: 12 }}>
        {chrome ? (
          <>
            <ToolButton icon={PanelLeft} label="Seitenleiste ein oder ausklappen" onPress={chrome.toggleSidebar} shortcut="Strg B" />
            <ToolButton disabled={!chrome.canGoBack} icon={ChevronLeft} label="Zurück" onPress={chrome.goBack} shortcut="Alt Links" />
            <RefreshButton />
          </>
        ) : null}
        {/* Clicks go through the name, so the window can be dragged there too. */}
        <View className="min-w-0 shrink justify-center pl-1" style={{ pointerEvents: "none" }}>
          <Text numberOfLines={1} tone="soft" variant="caption">
            OwnManagement
          </Text>
        </View>
      </div>
      <div data-tauri-drag-region style={COLUMN}>
        {chrome ? <SearchButton onPress={chrome.openSearch} /> : null}
      </div>
      <div data-tauri-drag-region style={{ alignItems: "stretch", display: "flex", justifyContent: "flex-end" }}>
        <WindowButton icon={Minus} label="Minimieren" onPress={() => appWindow.minimize()} />
        <WindowButton icon={maximized ? Copy : Square} label={maximized ? "Verkleinern" : "Maximieren"} onPress={() => appWindow.toggleMaximize()} />
        <WindowButton close icon={X} label="Schließen" onPress={() => appWindow.close()} />
      </div>
    </div>
  );
}
