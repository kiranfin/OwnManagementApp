import { createElement } from "react";
import { getWidgetInfo, requestWidgetUpdateById } from "react-native-android-widget";
import { fingerprint, forgetWidget, paintForEvent, paintPlaced } from "./paint";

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

describe("paintForEvent", () => {
  const target = { height: 196, widgetId: 7, widgetName: "Todos", width: 372 };

  it("draws at once with the size of the event, without asking the system for it", () => {
    const renderWidget = jest.fn();
    const renderer = jest.fn(({ width }: { width: number }) => element(`w${width}`));
    paintForEvent(renderWidget, target, renderer);
    expect(renderer).toHaveBeenCalledWith({ height: 196, width: 372 });
    expect(renderWidget).toHaveBeenCalledTimes(1);
    expect(infoMock).not.toHaveBeenCalled();
  });

  it("always draws, also the same content twice", () => {
    const renderWidget = jest.fn();
    paintForEvent(renderWidget, target, () => element("a"));
    paintForEvent(renderWidget, target, () => element("a"));
    expect(renderWidget).toHaveBeenCalledTimes(2);
  });
});

describe("paintPlaced", () => {
  it("lays every widget out for the size it has now", async () => {
    const renderer = jest.fn(({ width }: { width: number }) => element(`w${width}`));
    widgetAt(372, 196);
    await paintPlaced("Todos", renderer);
    expect(renderer).toHaveBeenCalledWith({ height: 196, width: 372 });
    expect(drawMock).toHaveBeenCalledTimes(1);
  });

  it("skips a widget that already shows the same content, also after an event drew it", async () => {
    paintForEvent(jest.fn(), { height: 92, widgetId: 7, widgetName: "Todos", width: 180 }, () => element("a"));
    await paintPlaced("Todos", () => element("a"));
    expect(drawMock).not.toHaveBeenCalled();
  });

  it("draws again when the widget was resized", async () => {
    const renderer = () => element("a");
    await paintPlaced("Todos", renderer);
    widgetAt(372, 92);
    await paintPlaced("Todos", renderer);
    expect(drawMock).toHaveBeenCalledTimes(2);
  });

  it("draws nothing when no widget of the kind is placed", async () => {
    infoMock.mockResolvedValue([]);
    await paintPlaced("Todos", () => element("a"));
    expect(drawMock).not.toHaveBeenCalled();
  });
});
