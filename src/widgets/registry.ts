import { BusBahnWidget } from "./BusBahnWidget";
import { EinkaufWidget } from "./EinkaufWidget";
import { HeuteWidget } from "./HeuteWidget";
import { TodosWidget } from "./TodosWidget";
import { WidgetDefinition } from "./types";
import { WetterWidget } from "./WetterWidget";

/** Every widget of the picker by the name registered in the `react-native-android-widget` plugin (app.json). */
export const WIDGETS = {
  BusBahn: BusBahnWidget,
  Einkauf: EinkaufWidget,
  Heute: HeuteWidget,
  Todos: TodosWidget,
  Wetter: WetterWidget
} satisfies Record<string, WidgetDefinition>;

export type WidgetName = keyof typeof WIDGETS;

export const WIDGET_NAMES = Object.keys(WIDGETS) as WidgetName[];

export function isWidgetName(name: string): name is WidgetName {
  return name in WIDGETS;
}

/** The widgets that show a query root, so a change of that data redraws them. */
export function widgetsForQueryRoot(root: unknown) {
  return WIDGET_NAMES.filter((name) => WIDGETS[name].queryRoots.some((candidate) => candidate === root));
}
