import { getWidgetInfo } from "react-native-android-widget";
import { DrawMode, prepare } from "./draw";
import { paintPlaced } from "./paint";
import { WIDGET_NAMES, WidgetName } from "./registry";

/** Fresh loads that are running, per widget kind. Several widgets of one kind get their own system update at once, they share one load. */
const loading = new Map<WidgetName, Promise<void>>();

async function updateWidget(name: WidgetName, mode: DrawMode) {
  // No placed widget of this kind: nothing to load or draw.
  if (!(await getWidgetInfo(name)).length) return;
  await paintPlaced(name, await prepare(name, mode));
}

function updateOnce(name: WidgetName, mode: DrawMode) {
  if (mode === "cached") return updateWidget(name, mode);
  const running = loading.get(name);
  if (running) return running;

  const job = updateWidget(name, mode).finally(() => loading.delete(name));
  loading.set(name, job);
  return job;
}

/**
 * Redraws the placed widgets of these kinds, each at the size it has when it is drawn. "cached" draws what is on the
 * device, "fresh" loads from the backend first. A widget whose content did not change is not drawn again. A failing
 * widget is logged and never stops the others.
 */
export async function updateWidgets(names: readonly WidgetName[], mode: DrawMode) {
  await Promise.all(names.map((name) => updateOnce(name, mode).catch((error: unknown) => console.warn(`Widget ${name} konnte nicht aktualisiert werden`, error))));
}

export const updateAllWidgets = (mode: DrawMode) => updateWidgets(WIDGET_NAMES, mode);
