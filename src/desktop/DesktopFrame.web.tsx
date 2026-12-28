import { PropsWithChildren } from "react";
import { View } from "react-native";
import { isDesktop } from "../web/desktop";
import { openLinksInBrowser } from "../web/desktopLinks";
import { TitleBar } from "./TitleBar";

// Before the first screen can open a link.
openLinksInBrowser();

/** The Windows app has no title bar from Windows, so it draws its own above the app. A plain browser gets neither. */
export function DesktopFrame({ children }: PropsWithChildren) {
  if (!isDesktop) return <>{children}</>;

  return (
    <View className="flex-1">
      <TitleBar />
      <View className="flex-1">{children}</View>
    </View>
  );
}
