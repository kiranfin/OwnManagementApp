import type { JSX } from "react";
import { getWidgetInfo, requestWidgetUpdateById } from "react-native-android-widget";
import type { WidgetName } from "./registry";
import type { WidgetRenderer } from "./types";

type Size = { height: number; width: number };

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
  if (newestJob.get(widgetId) !== ticket) return;
  const info = (await getWidgetInfo(widgetName)).find((widget) => widget.widgetId === widgetId);
  if (!info || newestJob.get(widgetId) !== ticket) return;

  const size = { height: info.height, width: info.width };
  const element = renderer(size);
  const print = fingerprint(element, size);
  if (!force && painted.get(widgetId) === print) return;

  painted.set(widgetId, print);
  await requestWidgetUpdateById({ renderWidget: () => element, widgetId, widgetName });
}
