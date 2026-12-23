import { BusBahnWidget } from "./BusBahnWidget";
import { EinkaufWidget } from "./EinkaufWidget";
import { GeburtstageWidget } from "./GeburtstageWidget";
import { HaushaltWidget } from "./HaushaltWidget";
import { HealthWidget } from "./HealthWidget";
import { HeuteWidget } from "./HeuteWidget";
import { KantineWidget } from "./KantineWidget";
import { NotizenWidget } from "./NotizenWidget";
import { SchlafWidget } from "./SchlafWidget";
import { SchritteWidget } from "./SchritteWidget";
import { TodosWidget } from "./TodosWidget";
import { UniWidget } from "./UniWidget";
import { WatchlistWidget } from "./WatchlistWidget";
import { WasserWidget } from "./WasserWidget";
import { WidgetDefinition } from "./types";
import { WetterWidget } from "./WetterWidget";

/** Every widget of the picker by the name registered in the `react-native-android-widget` plugin (app.json). */
export const WIDGETS = {
  BusBahn: BusBahnWidget,
  Einkauf: EinkaufWidget,
  Geburtstage: GeburtstageWidget,
  Haushalt: HaushaltWidget,
  Health: HealthWidget,
  Heute: HeuteWidget,
  Kantine: KantineWidget,
  Notizen: NotizenWidget,
  Schlaf: SchlafWidget,
  Schritte: SchritteWidget,
  Todos: TodosWidget,
  Uni: UniWidget,
  Wasser: WasserWidget,
  Watchlist: WatchlistWidget,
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
