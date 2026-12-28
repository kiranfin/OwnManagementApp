import { PropsWithChildren } from "react";
import { View } from "react-native";
import { isDesktop } from "../web/desktop";
import { openLinksInBrowser } from "../web/desktopLinks";
import { DesktopStyles } from "./DesktopStyles";
import { TitleBar } from "./TitleBar";

// Before the first screen can open a link.
openLinksInBrowser();

/**
 * Adds what the window of the web build needs: the desktop styles everywhere, and in the Windows app its own title bar, since
 * it has none from Windows.
 */
export function DesktopFrame({ children }: PropsWithChildren) {
  return (
    <View className="flex-1">
      <DesktopStyles />
      {isDesktop ? <TitleBar /> : null}
      <View className="flex-1">{children}</View>
    </View>
  );
}
