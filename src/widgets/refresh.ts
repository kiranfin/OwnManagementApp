import { prepareCached, prepareFresh, prepareLoading } from "./draw";
import { paintWidget } from "./paint";
import type { WidgetName } from "./registry";

type RefreshOptions = {
  ticket: number;
  widgetId: number;
  widgetName: WidgetName;
};

/**
 * Brings one widget up to date after the system asked for it (added, periodic update, resized). It shows what is saved
 * at once, or the loading card when nothing is, and draws again only if the backend has something different.
 * A resize does the same: the saved data is drawn for the new size right away, the request runs in parallel for the
 * jobs of every step of the drag but is only sent once, and only the last job draws.
 */
export async function refreshWidget({ ticket, widgetId, widgetName }: RefreshOptions) {
  const cached = await prepareCached(widgetName).catch((error: unknown) => {
    console.warn(`Widget ${widgetName}: gespeicherte Daten konnten nicht gelesen werden`, error);
    return null;
  });
  await paintWidget({ force: true, renderer: cached ?? (await prepareLoading(widgetName)), ticket, widgetId, widgetName });
  await paintWidget({ renderer: await prepareFresh(widgetName), ticket, widgetId, widgetName });
}
