import type { JSX } from "react";
import { ensureCacheRestored } from "./cache";
import { loadWidgetColors, loadWidgetContext } from "./environment";
import { SignedOutWidget } from "./parts/WidgetShell";
import { WIDGETS, WidgetName } from "./registry";

type Size = { height: number; width: number };

/**
 * `cached`: what is on the device, without a request (falls back to loading when nothing is saved yet).
 * `fresh`: loads from the backend, then draws.
 */
export type DrawMode = "cached" | "fresh";

/** The widget as it is drawn right now: the signed out card without a session, else its layout for `size`. */
export async function drawWidget(name: WidgetName, size: Size, mode: DrawMode): Promise<JSX.Element> {
  const context = await loadWidgetContext();
  if (!context) return <SignedOutWidget colors={await loadWidgetColors()} />;

  await ensureCacheRestored();
  if (mode === "cached") {
    const cached = await WIDGETS[name].cached(context);
    if (cached) return cached(size);
  }
  const fresh = await WIDGETS[name].fresh(context);
  return fresh(size);
}
