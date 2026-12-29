import { openUrl } from "@tauri-apps/plugin-opener";
import { Linking } from "react-native";
import { isDesktop } from "./desktop";

/**
 * The app window never leaves the app, so inside the Windows app every `Linking.openURL` goes to the default browser.
 * It fails for schemes that are not allowed or have no program, like on a phone without the other app.
 */
export function openLinksInBrowser() {
  if (isDesktop) Linking.openURL = (url: string) => openUrl(url);
}
