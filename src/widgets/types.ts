import type { JSX } from "react";
import type { WidgetColors } from "./theme";
import type { WidgetSession } from "./session";

/** Everything a widget needs besides its own data. */
export type WidgetContext = { colors: WidgetColors; now: Date; session: WidgetSession };

/** Draws a widget for the size in dp the launcher gave it. */
export type WidgetRenderer = (size: { height: number; width: number }) => JSX.Element;

/**
 * One widget of the picker. `cached` draws what is on the device without a request (null when nothing is there yet; async because settings are read from the device),
 * `fresh` loads from the backend and falls back to the cache when that fails.
 */
export type WidgetDefinition = {
  cached: (context: WidgetContext) => Promise<WidgetRenderer | null>;
  fresh: (context: WidgetContext) => Promise<WidgetRenderer>;
  /** First part of every query key this widget shows. A change there redraws the widget. */
  queryRoots: readonly string[];
};

/** Builds a definition from a read (cache), a fetch and a view. `data` of the cache read may be missing. */
export function defineWidget<T>(spec: {
  fetch: (context: WidgetContext) => Promise<T>;
  queryRoots: readonly string[];
  read: (context: WidgetContext) => Promise<T | null> | T | null;
  view: (data: T, context: WidgetContext, size: { height: number; width: number }) => JSX.Element;
}): WidgetDefinition {
  return {
    cached: async (context) => {
      const data = await spec.read(context);
      return data === null ? null : (size) => spec.view(data, context, size);
    },
    fresh: async (context) => {
      const data = await spec.fetch(context);
      return (size) => spec.view(data, context, size);
    },
    queryRoots: spec.queryRoots
  };
}
