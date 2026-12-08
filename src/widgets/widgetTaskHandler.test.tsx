import type { WidgetTaskHandlerProps } from "react-native-android-widget";
import { prepareShown } from "./draw";
import { paintForEvent } from "./paint";
import { updateWidgets } from "./updates";
import { widgetTaskHandler } from "./widgetTaskHandler";

jest.mock("./draw", () => ({ prepareShown: jest.fn() }));
jest.mock("./paint", () => ({ forgetWidget: jest.fn(), paintForEvent: jest.fn() }));
jest.mock("./updates", () => ({ updateWidgets: jest.fn().mockResolvedValue(undefined) }));
jest.mock("./environment", () => ({ loadWidgetContext: jest.fn().mockResolvedValue(null) }));
jest.mock("./actions", () => ({}));
jest.mock("./registry", () => ({ isWidgetName: (name: string) => name === "Todos", widgetsForQueryRoot: () => ["Todos", "Heute"] }));
jest.mock("./widgetLog", () => ({ logWidget: jest.fn() }));

const saved = jest.fn();
const order: string[] = [];

function event(widgetAction: WidgetTaskHandlerProps["widgetAction"], extra: Partial<WidgetTaskHandlerProps> = {}): WidgetTaskHandlerProps {
  return { renderWidget: jest.fn(), widgetAction, widgetInfo: { height: 196, screenInfo: {} as never, widgetId: 7, widgetName: "Todos", width: 372 }, ...extra };
}

beforeEach(() => {
  jest.clearAllMocks();
  order.length = 0;
  jest.mocked(prepareShown).mockResolvedValue({ renderer: saved, saved: true });
  jest.mocked(paintForEvent).mockImplementation(() => void order.push("draw"));
  jest.mocked(updateWidgets).mockImplementation(async (_names, mode) => void order.push(mode));
});

describe("widgetTaskHandler", () => {
  it("draws a resized widget from what is saved, at the new size, and loads nothing", async () => {
    const props = event("WIDGET_RESIZED");
    await widgetTaskHandler(props);
    expect(paintForEvent).toHaveBeenCalledWith(props.renderWidget, props.widgetInfo, saved);
    expect(updateWidgets).not.toHaveBeenCalled();
  });

  it("loads a resized widget that had nothing saved, it must not stay on the loading card", async () => {
    jest.mocked(prepareShown).mockResolvedValue({ renderer: saved, saved: false });
    await widgetTaskHandler(event("WIDGET_RESIZED"));
    expect(order).toEqual(["draw", "fresh"]);
  });

  it.each(["WIDGET_ADDED", "WIDGET_UPDATE"] as const)("draws first and loads fresh data afterwards on %s", async (action) => {
    await widgetTaskHandler(event(action));
    expect(order).toEqual(["draw", "fresh"]);
  });

  it("loads the tapped widget fresh and redraws the others that show the same data", async () => {
    await widgetTaskHandler(event("WIDGET_CLICK", { clickAction: "TICK_TODO", clickActionData: { id: "t1" } }));
    expect(updateWidgets).toHaveBeenNthCalledWith(1, ["Todos"], "fresh");
    expect(updateWidgets).toHaveBeenNthCalledWith(2, ["Heute"], "cached");
  });

  it("draws nothing for a removed widget", async () => {
    await widgetTaskHandler(event("WIDGET_DELETED"));
    expect(paintForEvent).not.toHaveBeenCalled();
  });
});
