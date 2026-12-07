import type { WidgetTaskHandlerProps } from "react-native-android-widget";
import { tickShoppingItem, tickTodo } from "./actions";
import { CLICK_ACTIONS } from "./clickActions";
import { drawWidget } from "./draw";
import { loadWidgetContext } from "./environment";
import { isWidgetName, WidgetName, widgetsForQueryRoot } from "./registry";
import { updateWidgets } from "./updates";

type Size = { height: number; width: number };
type Render = WidgetTaskHandlerProps["renderWidget"];

/** Query root of the data a tap changes, so the other widgets that show it are redrawn too. */
const ACTION_ROOTS: Record<string, string> = {
  [CLICK_ACTIONS.tickShoppingItem]: "shopping-lists",
  [CLICK_ACTIONS.tickTodo]: "todos"
};

async function runAction(action: string, data: Record<string, unknown>, name: WidgetName, size: Size, render: Render) {
  const context = await loadWidgetContext();
  const id = typeof data.id === "string" ? data.id : null;
  const redraw = async () => render(await drawWidget(name, size, "cached"));
  if (!context) return;

  if (action === CLICK_ACTIONS.tickTodo && id) await tickTodo(context.session.userId, id, redraw);
  if (action === CLICK_ACTIONS.tickShoppingItem && id) await tickShoppingItem(context.session.userId, id, redraw);
}

async function handleClick(action: string | undefined, data: Record<string, unknown> | undefined, name: WidgetName, size: Size, render: Render) {
  if (action) await runAction(action, data ?? {}, name, size, render);
  render(await drawWidget(name, size, "fresh"));

  const root = action ? ACTION_ROOTS[action] : undefined;
  if (root) await updateWidgets(widgetsForQueryRoot(root).filter((other) => other !== name), "cached");
}

/**
 * Entry of every widget event, also when the app is closed. A new or resized widget draws what is on the device
 * first and the fresh data a moment later, so it is never empty while the request runs.
 */
export async function widgetTaskHandler({ clickAction, clickActionData, renderWidget, widgetAction, widgetInfo }: WidgetTaskHandlerProps) {
  const { height, widgetName, width } = widgetInfo;
  if (!isWidgetName(widgetName) || widgetAction === "WIDGET_DELETED") return;
  const size = { height, width };

  try {
    if (widgetAction === "WIDGET_CLICK") {
      await handleClick(clickAction, clickActionData, widgetName, size, renderWidget);
      return;
    }
    renderWidget(await drawWidget(widgetName, size, "cached"));
    renderWidget(await drawWidget(widgetName, size, "fresh"));
  } catch (error) {
    console.error(`Widget ${widgetName} konnte nicht gezeichnet werden`, error);
  }
}
