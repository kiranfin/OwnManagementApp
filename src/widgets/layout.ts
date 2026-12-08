/** The five layouts every widget draws. Columns first, then rows, in home screen cells. */
export type WidgetSize = "2x1" | "2x2" | "4x1" | "4x2" | "4x4";

/**
 * Width in dp from which a widget counts as four cells wide. Four cells are about 290dp or more on phones, three
 * about 210 to 260dp. Three cells use the narrow layouts, which stretch, instead of squeezing a layout made for four.
 */
const WIDE_FROM_WIDTH = 270;
/** Heights in dp from which a widget counts as two or four cells high. */
const TWO_ROWS_FROM_HEIGHT = 130;
const FOUR_ROWS_FROM_HEIGHT = 260;

/**
 * The layout class for the size the launcher gave the widget. A 2x4 (narrow and tall) uses the 2x2 layout and
 * lets list based widgets add rows, a 4x3 uses the 4x4 layout with fewer rows.
 */
export function widgetSize(width: number, height: number): WidgetSize {
  const columns = width >= WIDE_FROM_WIDTH ? 4 : 2;
  if (height < TWO_ROWS_FROM_HEIGHT) return `${columns}x1`;
  if (height < FOUR_ROWS_FROM_HEIGHT) return `${columns}x2`;
  return columns === 4 ? "4x4" : "2x2";
}

/** How many rows of `rowHeight` fit into `available` dp, never negative and never more than `max`. */
export function fitRows(available: number, rowHeight: number, max = Number.POSITIVE_INFINITY) {
  return Math.min(max, Math.max(0, Math.floor(available / rowHeight)));
}

/** Default size in dp of each layout, as drawn in the canvas. Used by the dev preview screen. */
export const WIDGET_SIZES_DP: Record<WidgetSize, { height: number; width: number }> = {
  "2x1": { height: 92, width: 180 },
  "2x2": { height: 196, width: 180 },
  "4x1": { height: 92, width: 372 },
  "4x2": { height: 196, width: 372 },
  "4x4": { height: 404, width: 372 }
};

export const WIDGET_SIZE_ORDER: WidgetSize[] = ["2x1", "2x2", "4x1", "4x2", "4x4"];
