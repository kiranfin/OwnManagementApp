import { useThemeStore } from "../store/theme.store";
import { loadWidgetSession } from "./session";
import { widgetColors } from "./theme";
import type { WidgetContext } from "./types";

/**
 * Colors of the theme chosen in the app (Einstellungen). The store is read from the device first, because
 * a widget can be drawn while the app is closed and no React tree has loaded it.
 */
export async function loadWidgetColors() {
  await useThemeStore.persist.rehydrate();
  const { accent, mode } = useThemeStore.getState();
  return widgetColors(mode, accent);
}

/** Theme and session for drawing a widget, or null when nobody is signed in. */
export async function loadWidgetContext(): Promise<WidgetContext | null> {
  const [colors, session] = await Promise.all([loadWidgetColors(), loadWidgetSession()]);
  return session ? { colors, now: new Date(), session } : null;
}
