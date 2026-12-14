import type { WidgetTaskHandlerProps } from "react-native-android-widget";
import { addWaterGlass, tickEpisode, tickHousehold, tickNoteItem, tickShoppingItem, tickTodo, tickUniDeadline } from "./actions";
import { CLICK_ACTIONS } from "./clickActions";
import { prepareShown } from "./draw";
import { loadWidgetContext } from "./environment";
import { forgetWidget, paintForEvent } from "./paint";
import { isWidgetName, WidgetName, widgetsForQueryRoot } from "./registry";
import { updateWidgets } from "./updates";
import { logWidget } from "./widgetLog";

/** Draws the widget of the event again from what is saved. */
type Redraw = () => Promise<void>;

/** Query root of the data a tap changes, so the other widgets that show it are redrawn too. */
const ACTION_ROOTS: Record<string, string> = {
  [CLICK_ACTIONS.addWater]: "nutrition",
  [CLICK_ACTIONS.tickEpisode]: "watchlist",
  [CLICK_ACTIONS.tickHousehold]: "household",
  [CLICK_ACTIONS.tickNoteItem]: "notes",
  [CLICK_ACTIONS.tickShoppingItem]: "shopping-lists",
  [CLICK_ACTIONS.tickTodo]: "todos",
  [CLICK_ACTIONS.tickUniDeadline]: "todos"
};

async function runAction(action: string, data: Record<string, unknown>, redraw: Redraw) {
  const context = await loadWidgetContext();
  const id = typeof data.id === "string" ? data.id : null;
  if (!context || !id) return;

  const line = typeof data.line === "number" ? data.line : null;
  const { userId } = context.session;

  if (action === CLICK_ACTIONS.addWater) await addWaterGlass(userId, redraw);
  if (action === CLICK_ACTIONS.tickTodo) await tickTodo(userId, id, redraw);
  if (action === CLICK_ACTIONS.tickUniDeadline) await tickUniDeadline(userId, id, redraw);
  if (action === CLICK_ACTIONS.tickShoppingItem) await tickShoppingItem(userId, id, redraw);
  if (action === CLICK_ACTIONS.tickHousehold) await tickHousehold(userId, id, redraw);
  if (action === CLICK_ACTIONS.tickEpisode) await tickEpisode(userId, id, redraw);
  if (action === CLICK_ACTIONS.tickNoteItem && line !== null) await tickNoteItem(userId, id, line, redraw);
}

/**
 * A tap inside a widget: the change shows at once (drawn from the cache), then it is sent. Afterwards the tapped
 * widget loads fresh data (the backend may have worked something out, like the next due date) and the other widgets
 * that show the same data are redrawn from the cache.
 */
async function handleClick(action: string | undefined, data: Record<string, unknown>, widgetName: WidgetName, redraw: Redraw) {
  if (action) await runAction(action, data, redraw);
  await updateWidgets([widgetName], "fresh");

  const root = action ? ACTION_ROOTS[action] : undefined;
  if (root) await updateWidgets(widgetsForQueryRoot(root).filter((other) => other !== widgetName), "cached");
}

/**
 * Entry of every widget event, also when the app is closed. Like the TTRTracker widgets it draws first and loads
 * second: the widget is drawn right away from what is saved, with the size of the event, so a new or resized widget
 * never waits for the network. A resize stops there when there was saved data. A new widget and the periodic update then load fresh data,
 * which redraws every widget of the kind at the size it has by then.
 */
export async function widgetTaskHandler({ clickAction, clickActionData, renderWidget, widgetAction, widgetInfo }: WidgetTaskHandlerProps) {
  const { widgetId, widgetName } = widgetInfo;
  logWidget(`${widgetAction} ${widgetName} ${widgetId} ${widgetInfo.width}x${widgetInfo.height}`);
  if (widgetAction === "WIDGET_DELETED") {
    forgetWidget(widgetId);
    return;
  }
  if (!isWidgetName(widgetName)) return;
  /** Draws from what is saved, true when there was saved data (false: the loading card). */
  const drawShown = async () => {
    const shown = await prepareShown(widgetName);
    paintForEvent(renderWidget, widgetInfo, shown.renderer);
    return shown.saved;
  };
  const redraw = async () => {
    await drawShown();
  };

  try {
    if (widgetAction === "WIDGET_CLICK") {
      await handleClick(clickAction, clickActionData ?? {}, widgetName, redraw);
      return;
    }
    const saved = await drawShown();
    // A resize only needs the new layout, unless there was nothing saved to lay out (only the loading card).
    if (widgetAction !== "WIDGET_RESIZED" || !saved) await updateWidgets([widgetName], "fresh");
  } catch (error) {
    console.error(`Widget ${widgetName} konnte nicht gezeichnet werden`, error);
    logWidget(`${widgetName} ${widgetId} Fehler`, error);
  }
}
