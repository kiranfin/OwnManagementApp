import type { WidgetTaskHandlerProps } from "react-native-android-widget";
import { tickEpisode, tickHousehold, tickNoteItem, tickShoppingItem, tickTodo } from "./actions";
import { CLICK_ACTIONS } from "./clickActions";
import { loadWidgetContext } from "./environment";
import { prepareCached, prepareFresh } from "./draw";
import { beginJob, forgetWidget, paintWidget } from "./paint";
import { refreshWidget } from "./refresh";
import { isWidgetName, WidgetName, widgetsForQueryRoot } from "./registry";
import { updateWidgets } from "./updates";
import { logWidget } from "./widgetLog";

type Target = { ticket: number; widgetId: number; widgetName: WidgetName };

/** Query root of the data a tap changes, so the other widgets that show it are redrawn too. */
const ACTION_ROOTS: Record<string, string> = {
  [CLICK_ACTIONS.tickEpisode]: "watchlist",
  [CLICK_ACTIONS.tickHousehold]: "household",
  [CLICK_ACTIONS.tickNoteItem]: "notes",
  [CLICK_ACTIONS.tickShoppingItem]: "shopping-lists",
  [CLICK_ACTIONS.tickTodo]: "todos"
};

async function redrawFromCache(target: Target) {
  const renderer = await prepareCached(target.widgetName);
  if (renderer) await paintWidget({ ...target, renderer });
}

async function runAction(action: string, data: Record<string, unknown>, target: Target) {
  const context = await loadWidgetContext();
  const id = typeof data.id === "string" ? data.id : null;
  if (!context || !id) return;

  const line = typeof data.line === "number" ? data.line : null;
  const { userId } = context.session;
  const redraw = () => redrawFromCache(target);

  if (action === CLICK_ACTIONS.tickTodo) await tickTodo(userId, id, redraw);
  if (action === CLICK_ACTIONS.tickShoppingItem) await tickShoppingItem(userId, id, redraw);
  if (action === CLICK_ACTIONS.tickHousehold) await tickHousehold(userId, id, redraw);
  if (action === CLICK_ACTIONS.tickEpisode) await tickEpisode(userId, id, redraw);
  if (action === CLICK_ACTIONS.tickNoteItem && line !== null) await tickNoteItem(userId, id, line, redraw);
}

async function handleClick(action: string | undefined, data: Record<string, unknown>, target: Target) {
  if (action) await runAction(action, data, target);
  await paintWidget({ ...target, renderer: await prepareFresh(target.widgetName) });

  const root = action ? ACTION_ROOTS[action] : undefined;
  if (root) await updateWidgets(widgetsForQueryRoot(root).filter((other) => other !== target.widgetName), "cached");
}

/**
 * Entry of every widget event, also when the app is closed. A new widget shows what is on the device (or a loading
 * card) at once and the fresh data when it arrives. Every event starts a job, an older job of the same widget stops
 * drawing when a newer one starts, so the widget never ends on an outdated size or state.
 */
export async function widgetTaskHandler({ clickAction, clickActionData, widgetAction, widgetInfo }: WidgetTaskHandlerProps) {
  const { widgetId, widgetName } = widgetInfo;
  logWidget(`${widgetAction} ${widgetName} ${widgetId} ${widgetInfo.width}x${widgetInfo.height}`);
  if (widgetAction === "WIDGET_DELETED") {
    forgetWidget(widgetId);
    return;
  }
  if (!isWidgetName(widgetName)) return;
  const target = { ticket: beginJob(widgetId), widgetId, widgetName };

  try {
    if (widgetAction === "WIDGET_CLICK") await handleClick(clickAction, clickActionData ?? {}, target);
    else await refreshWidget({ ...target, added: widgetAction === "WIDGET_ADDED" });
  } catch (error) {
    console.error(`Widget ${widgetName} konnte nicht gezeichnet werden`, error);
    logWidget(`${widgetName} ${widgetId} Fehler`, error);
  }
}
