import { prepareCached, prepareFresh, prepareLoading } from "./draw";
import { paintWidget } from "./paint";
import type { WidgetName } from "./registry";
import type { WidgetRenderer } from "./types";
import { logWidget } from "./widgetLog";

type RefreshOptions = {
  /** The widget was just placed on the home screen. */
  added?: boolean;
  ticket: number;
  widgetId: number;
  widgetName: WidgetName;
};

/**
 * A new widget is drawn once more after this pause. The launcher can still be setting the widget up when the first image
 * arrives and then ignores it, and nothing else would draw the widget before the next update.
 */
const SETTLE_MS = 2500;

/**
 * Brings one widget up to date after the system asked for it (added, periodic update, resized). A new widget gets the
 * loading card first, before anything is read from the device, so it is never empty while the rest loads. After that it
 * shows what is saved, or the loading card when nothing is, and draws again only if the backend has something different.
 * A resize does the same: the saved data is drawn for the new size right away, and only the last job of a drag draws.
 */
export async function refreshWidget({ added = false, ticket, widgetId, widgetName }: RefreshOptions) {
  const target = { ticket, widgetId, widgetName };
  const loading = await prepareLoading(widgetName);
  if (added) {
    logWidget(`${widgetName} ${widgetId} hinzugefügt`);
    await paintWidget({ ...target, force: true, renderer: loading });
  }

  const cached = await prepareCached(widgetName).catch((error: unknown) => {
    logWidget(`${widgetName} ${widgetId} gespeicherte Daten nicht lesbar`, error);
    return null;
  });
  let shown: WidgetRenderer = cached ?? loading;
  await paintWidget({ ...target, force: !added || Boolean(cached), renderer: shown });

  shown = await prepareFresh(widgetName);
  await paintWidget({ ...target, renderer: shown });

  if (added) {
    await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
    await paintWidget({ ...target, force: true, renderer: shown });
  }
}
