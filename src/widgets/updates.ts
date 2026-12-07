import { requestWidgetUpdate } from "react-native-android-widget";
import { DrawMode, drawWidget } from "./draw";
import { WIDGET_NAMES, WidgetName } from "./registry";

/**
 * Redraws the widgets on the home screen from inside the app. A name without an added widget is skipped by the
 * library. A failing widget is logged and never stops the others.
 */
export async function updateWidgets(names: readonly WidgetName[], mode: DrawMode) {
  await Promise.all(
    names.map((name) =>
      requestWidgetUpdate({
        renderWidget: (info) => drawWidget(name, info, mode),
        widgetName: name
      }).catch((error) => console.warn(`Widget ${name} konnte nicht aktualisiert werden`, error))
    )
  );
}

export const updateAllWidgets = (mode: DrawMode) => updateWidgets(WIDGET_NAMES, mode);
