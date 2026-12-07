import { prepareCached, prepareFresh, prepareLoading } from "./draw";
import { paintWidget } from "./paint";
import { refreshWidget } from "./refresh";
import type { WidgetRenderer } from "./types";

jest.mock("./draw", () => ({ prepareCached: jest.fn(), prepareFresh: jest.fn(), prepareLoading: jest.fn() }));
jest.mock("./paint", () => ({ paintWidget: jest.fn().mockResolvedValue(undefined) }));
jest.mock("./widgetLog", () => ({ logWidget: jest.fn() }));

const cachedMock = jest.mocked(prepareCached);
const paintMock = jest.mocked(paintWidget);

const loading: WidgetRenderer = jest.fn();
const cached: WidgetRenderer = jest.fn();
const fresh: WidgetRenderer = jest.fn();
const target = { ticket: 1, widgetId: 7, widgetName: "Todos" } as const;

/** The renderers drawn, in order. */
const drawn = () => paintMock.mock.calls.map(([options]) => options.renderer);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(prepareLoading).mockResolvedValue(loading);
  jest.mocked(prepareFresh).mockResolvedValue(fresh);
  cachedMock.mockResolvedValue(null);
});
afterEach(() => jest.useRealTimers());

describe("refreshWidget", () => {
  it("draws the loading card before it reads anything else when the widget was just added", async () => {
    jest.useFakeTimers();
    let readSession = false;
    cachedMock.mockImplementation(async () => {
      readSession = true;
      return null;
    });
    paintMock.mockImplementationOnce(async () => {
      expect(readSession).toBe(false);
    });

    const refreshing = refreshWidget({ ...target, added: true });
    await jest.advanceTimersByTimeAsync(3000);
    await refreshing;
    expect(drawn()[0]).toBe(loading);
    expect(drawn()).toContain(fresh);
  });

  it("draws a new widget once more after a pause, the launcher may have missed the first image", async () => {
    jest.useFakeTimers();
    const refreshing = refreshWidget({ ...target, added: true });
    await jest.advanceTimersByTimeAsync(3000);
    await refreshing;
    expect(drawn().at(-1)).toBe(fresh);
    expect(paintMock.mock.calls.at(-1)?.[0].force).toBe(true);
  });

  it("shows what is saved first, then the fresh data, for an update", async () => {
    cachedMock.mockResolvedValue(cached);
    await refreshWidget(target);
    expect(drawn()).toEqual([cached, fresh]);
  });

  it("shows the loading card when nothing is saved and the widget is not new", async () => {
    await refreshWidget(target);
    expect(drawn()).toEqual([loading, fresh]);
  });

  it("goes on with the loading card when the saved data cannot be read", async () => {
    cachedMock.mockRejectedValue(new Error("broken"));
    await refreshWidget(target);
    expect(drawn()).toEqual([loading, fresh]);
  });
});
