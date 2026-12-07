import { createElement } from "react";
import { getWidgetInfo, requestWidgetUpdateById } from "react-native-android-widget";
import { beginJob, fingerprint, forgetWidget, paintWidget } from "./paint";

jest.mock("react-native-android-widget", () => ({ getWidgetInfo: jest.fn(), requestWidgetUpdateById: jest.fn() }));
jest.mock("./widgetLog", () => ({ logWidget: jest.fn() }));

const infoMock = jest.mocked(getWidgetInfo);
const drawMock = jest.mocked(requestWidgetUpdateById);

const element = (text: string) => createElement("label", { text });

function widgetAt(width: number, height: number) {
  infoMock.mockResolvedValue([{ height, screenInfo: {}, widgetId: 7, widgetName: "Todos", width }] as never);
}

beforeEach(() => {
  jest.clearAllMocks();
  forgetWidget(7);
  widgetAt(180, 92);
});

describe("fingerprint", () => {
  const size = { height: 92, width: 180 };

  it("is the same for the same content and differs by content and size", () => {
    expect(fingerprint(element("a"), size)).toBe(fingerprint(element("a"), size));
    expect(fingerprint(element("a"), size)).not.toBe(fingerprint(element("b"), size));
    expect(fingerprint(element("a"), size)).not.toBe(fingerprint(element("a"), { ...size, width: 372 }));
  });

  it("ignores React internals", () => {
    const first = { ...element("a"), _owner: { name: "x" }, _store: {} };
    expect(fingerprint(first, size)).toBe(fingerprint(element("a"), size));
  });
});

describe("paintWidget", () => {
  it("lays the widget out for the size it has when it is drawn", async () => {
    const renderer = jest.fn(({ width }: { width: number }) => element(`w${width}`));
    widgetAt(372, 196);
    await paintWidget({ renderer, ticket: beginJob(7), widgetId: 7, widgetName: "Todos" });
    expect(renderer).toHaveBeenCalledWith({ height: 196, width: 372 });
    expect(drawMock).toHaveBeenCalledTimes(1);
  });

  it("does not draw the same content twice, unless forced", async () => {
    const renderer = () => element("a");
    const draw = (force = false) => paintWidget({ force, renderer, ticket: beginJob(7), widgetId: 7, widgetName: "Todos" });
    await draw();
    await draw();
    expect(drawMock).toHaveBeenCalledTimes(1);
    await draw(true);
    expect(drawMock).toHaveBeenCalledTimes(2);
  });

  it("draws again when the widget was resized", async () => {
    const renderer = () => element("a");
    await paintWidget({ renderer, ticket: beginJob(7), widgetId: 7, widgetName: "Todos" });
    widgetAt(372, 92);
    await paintWidget({ renderer, ticket: beginJob(7), widgetId: 7, widgetName: "Todos" });
    expect(drawMock).toHaveBeenCalledTimes(2);
  });

  it("lets an older job stop when a newer one started", async () => {
    const older = beginJob(7);
    beginJob(7);
    await paintWidget({ renderer: () => element("old"), ticket: older, widgetId: 7, widgetName: "Todos" });
    expect(drawMock).not.toHaveBeenCalled();
  });

  it("waits until a new widget reports a size, it cannot be drawn without one", async () => {
    jest.useFakeTimers();
    widgetAt(0, 0);
    const painting = paintWidget({ renderer: ({ width }) => element(`w${width}`), ticket: beginJob(7), widgetId: 7, widgetName: "Todos" });
    await jest.advanceTimersByTimeAsync(600);
    expect(drawMock).not.toHaveBeenCalled();

    widgetAt(372, 196);
    await jest.advanceTimersByTimeAsync(300);
    await painting;
    expect(drawMock).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it("gives up on a widget that never gets a size", async () => {
    jest.useFakeTimers();
    widgetAt(0, 0);
    const painting = paintWidget({ renderer: () => element("a"), ticket: beginJob(7), widgetId: 7, widgetName: "Todos" });
    await jest.advanceTimersByTimeAsync(10_000);
    await painting;
    expect(drawMock).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("draws nothing for a widget that was removed", async () => {
    infoMock.mockResolvedValue([]);
    await paintWidget({ renderer: () => element("a"), ticket: beginJob(7), widgetId: 7, widgetName: "Todos" });
    expect(drawMock).not.toHaveBeenCalled();
  });
});
