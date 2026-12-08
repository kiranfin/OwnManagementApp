import type { JSX } from "react";
import { getWidgetInfo, requestWidgetUpdateById } from "react-native-android-widget";
import type { WidgetName } from "./registry";
import type { WidgetRenderer } from "./types";
import { logWidget } from "./widgetLog";

type Size = { height: number; width: number };

/** What each widget shows right now, so a redraw from the app that would change nothing is skipped and does not flicker. */
const painted = new Map<number, string>();

/** Forgets a removed widget. */
export function forgetWidget(widgetId: number) {
  painted.delete(widgetId);
}

/**
 * A text that is the same for the same content and size. Only props are read: a function component has no
 * output yet, its data is in its props. Keys starting with `_` are React internals.
 */
export function fingerprint(element: JSX.Element, size: Size) {
  return JSON.stringify([size.width, size.height, element], (key, value: unknown) => (key.startsWith("_") || key === "$$typeof" ? undefined : value));
}

type EventTarget = { height: number; widgetId: number; widgetName: string; width: number };

/**
 * Draws the widget an event is about (added, update, resize, tap) right away, with the `renderWidget` of the task and
 * the size the event carries. It always draws: the system asked, and the launcher may have lost the image.
 */
export function paintForEvent(renderWidget: (element: JSX.Element) => void, target: EventTarget, renderer: WidgetRenderer) {
  const size = { height: target.height, width: target.width };
  const element = renderer(size);
  painted.set(target.widgetId, fingerprint(element, size));
  renderWidget(element);
  logWidget(`${target.widgetName} ${target.widgetId} gezeichnet ${size.width}x${size.height}`);
}

/**
 * Redraws every placed widget of one kind, each for the size it has now (read after all loading, so a widget resized
 * meanwhile still gets the right layout). A widget whose content and size did not change is skipped.
 */
export async function paintPlaced(widgetName: WidgetName, renderer: WidgetRenderer) {
  const widgets = await getWidgetInfo(widgetName);
  await Promise.all(
    widgets.map(async ({ height, widgetId, width }) => {
      const size = { height, width };
      const element = renderer(size);
      const print = fingerprint(element, size);
      if (painted.get(widgetId) === print) return;

      painted.set(widgetId, print);
      await requestWidgetUpdateById({ renderWidget: () => element, widgetId, widgetName });
      logWidget(`${widgetName} ${widgetId} neu gezeichnet ${width}x${height}`);
    })
  );
}
