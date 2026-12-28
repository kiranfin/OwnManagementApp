import { HomeWidgetId } from "../../../utils/homeLayout";

/**
 * "full" spans its column, "half" sits two in a row where the column is wide enough, "photo" is a half that does not grow past
 * a readable width (its picture would fill the window), "tile" is like the tiles of the phone.
 */
export type CellSize = "full" | "half" | "photo" | "tile";

type Placement = { column: "main" | "side"; size: CellSize };

/** Where each widget goes on Heute of the Windows app. Inside a column the saved order of the widgets decides. */
export const WIDGET_PLACEMENT: Record<HomeWidgetId, Placement> = {
  brushing: { column: "side", size: "tile" },
  canteen: { column: "main", size: "half" },
  coc: { column: "side", size: "tile" },
  health: { column: "side", size: "full" },
  household: { column: "main", size: "half" },
  lectures: { column: "main", size: "full" },
  news: { column: "main", size: "photo" },
  notes: { column: "main", size: "half" },
  server: { column: "side", size: "tile" },
  sleep: { column: "side", size: "tile" },
  steps: { column: "side", size: "full" },
  tischtennis: { column: "side", size: "tile" },
  uni: { column: "main", size: "full" },
  watchlist: { column: "main", size: "half" }
};
