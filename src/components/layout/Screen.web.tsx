import { ScrollView, useWindowDimensions, View } from "react-native";
import { NARROW_WIDTH } from "../../desktop/shell.store";
import { useDesktopRefresh } from "../../desktop/useDesktopRefresh";
import { PAGE_MAX_WIDTH } from "./pageColumn";
import type { ScreenProps } from "./screenProps";

/**
 * Page of the Windows app: a centered column of readable width that scrolls with its scrollbar at the edge of the window.
 * Reloading goes through the button in the title bar instead of a pull.
 */
export function Screen({ children, columnWidth = PAGE_MAX_WIDTH, fab = false, inset = true, onRefresh, scroll = true }: ScreenProps) {
  const narrow = useWindowDimensions().width < NARROW_WIDTH;
  const padding = inset ? (narrow ? "p-5" : "px-7 py-5") : "";
  const column = { alignSelf: "center", maxWidth: columnWidth, width: "100%" } as const;
  useDesktopRefresh(onRefresh);

  if (!scroll) {
    return (
      <View className="flex-1 bg-paper">
        <View className={`flex-1 ${padding}`} style={column}>
          {children}
        </View>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-paper" keyboardShouldPersistTaps="handled">
      <View className={`gap-4 ${padding} ${fab ? "pb-20" : ""}`} style={column}>
        {children}
      </View>
    </ScrollView>
  );
}
