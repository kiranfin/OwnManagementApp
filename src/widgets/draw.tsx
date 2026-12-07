import { ensureCacheRestored } from "./cache";
import { loadWidgetColors, loadWidgetContext } from "./environment";
import { LoadingWidget, SignedOutWidget } from "./parts/WidgetShell";
import { WIDGETS, WidgetName } from "./registry";
import type { WidgetRenderer } from "./types";

/**
 * "cached": what is on the device, without a request. "fresh": loads from the backend first.
 * Both return a renderer, so the layout can still be chosen for the size the widget has when it is drawn.
 */
export type DrawMode = "cached" | "fresh";

async function signedOut(): Promise<WidgetRenderer> {
  const colors = await loadWidgetColors();
  return () => <SignedOutWidget colors={colors} />;
}

/** A card with the name of the widget, drawn while nothing is saved yet so a new widget is never empty. */
export async function prepareLoading(name: WidgetName): Promise<WidgetRenderer> {
  const colors = await loadWidgetColors();
  const { link, title } = WIDGETS[name];
  return () => <LoadingWidget colors={colors} link={link} title={title} />;
}

/** The widget from what is saved on the device, or null when nothing is saved yet. Signed out it is the sign in card. */
export async function prepareCached(name: WidgetName): Promise<WidgetRenderer | null> {
  const context = await loadWidgetContext();
  if (!context) return signedOut();

  await ensureCacheRestored();
  return WIDGETS[name].cached(context);
}

/** The widget with data from the backend, falling back to what is saved when the request fails. */
export async function prepareFresh(name: WidgetName): Promise<WidgetRenderer> {
  const context = await loadWidgetContext();
  if (!context) return signedOut();

  await ensureCacheRestored();
  return WIDGETS[name].fresh(context);
}

export async function prepare(name: WidgetName, mode: DrawMode) {
  return mode === "cached" ? prepareCached(name) : prepareFresh(name);
}
