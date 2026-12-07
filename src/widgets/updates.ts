import { getWidgetInfo } from "react-native-android-widget";
import { DrawMode, prepare, prepareFresh } from "./draw";
import { beginJob, paintWidget } from "./paint";
import { WIDGET_NAMES, WidgetName } from "./registry";

async function updateWidget(name: WidgetName, mode: DrawMode) {
  const widgets = await getWidgetInfo(name);
  if (!widgets.length) return;

  // Tickets first: whatever starts after this call takes over, even while the data of this one is still loading.
  const jobs = widgets.map((widget) => ({ ticket: beginJob(widget.widgetId), widgetId: widget.widgetId }));
  // Nothing saved yet: a widget that was never drawn (it was added while the app could not run its task) must not stay empty.
  const renderer = (await prepare(name, mode)) ?? (await prepareFresh(name));
  await Promise.all(jobs.map((job) => paintWidget({ ...job, renderer, widgetName: name })));
}

/**
 * Redraws the widgets on the home screen from inside the app. A name without an added widget is skipped. A widget
 * whose content did not change is not drawn again. A failing widget is logged and never stops the others.
 */
export async function updateWidgets(names: readonly WidgetName[], mode: DrawMode) {
  await Promise.all(names.map((name) => updateWidget(name, mode).catch((error: unknown) => console.warn(`Widget ${name} konnte nicht aktualisiert werden`, error))));
}

export const updateAllWidgets = (mode: DrawMode) => updateWidgets(WIDGET_NAMES, mode);
