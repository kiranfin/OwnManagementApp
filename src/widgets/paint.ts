import type { JSX } from "react";
import { getWidgetInfo, requestWidgetUpdateById } from "react-native-android-widget";
import type { WidgetName } from "./registry";
import type { WidgetRenderer } from "./types";
import { logWidget } from "./widgetLog";

type Size = { height: number; width: number };

/**
 * A widget that was just added can report a size of 0 for a moment, until the launcher has told Android how large it is.
 * The image cannot be drawn without a size, so the draw waits for it this long (attempts times pause).
 */
const SIZE_RETRY_MS = 300;
const SIZE_ATTEMPTS = 20;

/** Newest job per widget. A job that is no longer the newest stops before it draws, its data is out of date. */
const newestJob = new Map<number, number>();
/** What each widget shows right now, to skip a draw that would change nothing. */
const painted = new Map<number, string>();

/** Starts a job for one widget (a tap, an update, a resize). Older jobs of the widget will not draw any more. */
export function beginJob(widgetId: number) {
  const ticket = (newestJob.get(widgetId) ?? 0) + 1;
  newestJob.set(widgetId, ticket);
  return ticket;
}

/** Forgets a removed widget. */
export function forgetWidget(widgetId: number) {
  newestJob.delete(widgetId);
  painted.delete(widgetId);
}

/**
 * A text that is the same for the same content and size. Only props are read: a function component has no
 * output yet, its data is in its props. Keys starting with `_` are React internals.
 */
export function fingerprint(element: JSX.Element, size: Size) {
  return JSON.stringify([size.width, size.height, element], (key, value: unknown) => (key.startsWith("_") || key === "$$typeof" ? undefined : value));
}

type PaintOptions = {
  /** Draws even when the content is the same, for the system's own updates: the home screen may have lost the image. */
  force?: boolean;
  renderer: WidgetRenderer;
  ticket: number;
  widgetId: number;
  widgetName: WidgetName;
};

/**
 * Draws a widget for the size it has right now. The size is read last, after all loading: the launcher draws the
 * image at the current size, so a layout chosen earlier would not fit when the widget was resized meanwhile.
 * Nothing is drawn when a newer job took over or when the content is the same as on screen, so it does not flicker.
 */
export async function paintWidget({ force = false, renderer, ticket, widgetId, widgetName }: PaintOptions) {
  const size = await readSize(widgetName, widgetId, ticket);
  if (!size) return;

  const element = renderer(size);
  const print = fingerprint(element, size);
  if (!force && painted.get(widgetId) === print) return;

  painted.set(widgetId, print);
  await requestWidgetUpdateById({ renderWidget: () => element, widgetId, widgetName });
  logWidget(`${widgetName} ${widgetId} gezeichnet ${size.width}x${size.height}`);
}

/** The size the widget has now, or null when it was removed, a newer job took over or it never got a size. */
async function readSize(widgetName: WidgetName, widgetId: number, ticket: number): Promise<Size | null> {
  for (let attempt = 0; attempt < SIZE_ATTEMPTS; attempt += 1) {
    if (newestJob.get(widgetId) !== ticket) return null;
    const info = (await getWidgetInfo(widgetName)).find((widget) => widget.widgetId === widgetId);
    if (!info) {
      logWidget(`${widgetName} ${widgetId} nicht gefunden`);
      return null;
    }
    if (info.width > 0 && info.height > 0) return newestJob.get(widgetId) === ticket ? { height: info.height, width: info.width } : null;
    await new Promise((resolve) => setTimeout(resolve, SIZE_RETRY_MS));
  }
  logWidget(`${widgetName} ${widgetId} hat keine Größe`);
  return null;
}
