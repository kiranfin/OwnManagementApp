import { useThemeStore } from "../store/theme.store";
import { loadWidgetSession } from "./session";
import { widgetColors } from "./theme";
import type { WidgetContext } from "./types";

/**
 * Colors of the theme chosen in the app (Einstellungen). The store is read from the device when it is not loaded yet,
 * because a widget can be drawn while the app is closed and no React tree has loaded it. A store that is loaded is
 * never read again: a rehydrate replaces the accent with a new object, which made `WidgetSync` redraw every widget,
 * which loaded the colors again, without end.
 */
export async function loadWidgetColors() {
  if (!useThemeStore.persist.hasHydrated()) await useThemeStore.persist.rehydrate();
  const { accent, mode } = useThemeStore.getState();
  return widgetColors(mode, accent);
}

/** Theme and session for drawing a widget, or null when nobody is signed in. */
export async function loadWidgetContext(): Promise<WidgetContext | null> {
  const [colors, session] = await Promise.all([loadWidgetColors(), loadWidgetSession()]);
  return session ? { colors, now: new Date(), session } : null;
}
