import { QueryClient } from "@tanstack/react-query";
import { nutritionApi } from "../api/nutrition.api";
import { SleepNight } from "../types";
import { readSleepSessions } from "./healthConnect";
import { FILE_DAYS, HISTORY_DAYS, importSleepFile, importSleepHistory } from "./sleepHistory";
import { saveNight } from "./sleepSave";

jest.mock("../api/nutrition.api", () => ({ nutritionApi: { sleep: jest.fn() } }));
jest.mock("./healthConnect", () => ({ readSleepSessions: jest.fn() }));
jest.mock("./sleepSave", () => ({ saveNight: jest.fn() }));

const sleepMock = jest.mocked(nutritionApi.sleep);
const readMock = jest.mocked(readSleepSessions);
const saveMock = jest.mocked(saveNight);

const NOW = new Date(2026, 11, 21, 9, 0);

/** A watch night that ends on the given day at 06:30 local time and lasts 7 hours. */
function session(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  const end = new Date(year, month - 1, date, 6, 30);
  return { endTime: end.toISOString(), startTime: new Date(end.getTime() - 7 * 3_600_000).toISOString() };
}

function stored(day: string, overrides: Partial<SleepNight> = {}): SleepNight {
  return {
    asleepMin: 400,
    awakenings: [],
    awakeMin: 0,
    bedAt: "2026-12-20T23:30:00.000Z",
    confidence: "OK",
    corrected: false,
    day,
    firstApp: null,
    ignored: false,
    phoneBedAt: null,
    phoneWakeAt: null,
    preSleepApps: null,
    preSleepMin: null,
    source: "PHONE",
    stages: null,
    wakeAt: "2026-12-21T06:10:00.000Z",
    ...overrides
  };
}

const context = { latencyMin: 10, queryClient: new QueryClient(), token: "t", userId: "u1" };

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  jest.clearAllMocks();
  saveMock.mockResolvedValue(null);
});

afterEach(() => jest.useRealTimers());

describe("importSleepHistory", () => {
  it("saves every night of Health Connect that is not stored as a watch night and counts them", async () => {
    sleepMock.mockResolvedValue([]);
    readMock.mockResolvedValue([session("2026-12-21"), session("2026-12-20"), session("2026-12-10")]);

    expect(await importSleepHistory(context)).toEqual({ found: 3, saved: 3 });
    expect(saveMock.mock.calls.map((call) => call[3]).sort()).toEqual(["2026-12-10", "2026-12-20", "2026-12-21"]);
    expect(saveMock.mock.calls[0][4]).toMatchObject({ source: "HEALTH_CONNECT" });
  });

  it("reads 30 days of nights with one request each for the sessions and the stored nights", async () => {
    sleepMock.mockResolvedValue([]);
    readMock.mockResolvedValue([]);

    await importSleepHistory(context);

    expect(HISTORY_DAYS).toBe(30);
    expect(sleepMock).toHaveBeenCalledWith("t", "2026-11-22", "2026-12-21");
    expect(readMock).toHaveBeenCalledTimes(1);
  });

  it("leaves corrected, ignored and watch nights alone", async () => {
    sleepMock.mockResolvedValue([stored("2026-12-21", { corrected: true, source: "MANUAL" }), stored("2026-12-20", { ignored: true }), stored("2026-12-19", { source: "HEALTH_CONNECT" })]);
    readMock.mockResolvedValue([session("2026-12-21"), session("2026-12-20"), session("2026-12-19")]);

    expect(await importSleepHistory(context)).toEqual({ found: 3, saved: 0 });
    expect(saveMock).not.toHaveBeenCalled();
  });

  it("keeps the phone's own night as the estimate next to the watch night that replaces it", async () => {
    sleepMock.mockResolvedValue([stored("2026-12-21")]);
    readMock.mockResolvedValue([session("2026-12-21")]);

    await importSleepHistory(context);

    expect(saveMock.mock.calls[0][4]).toMatchObject({ phoneBedAt: "2026-12-20T23:20:00.000Z", phoneWakeAt: "2026-12-21T06:10:00.000Z", source: "HEALTH_CONNECT" });
  });

  it("reports nothing found when Health Connect holds no night at all", async () => {
    sleepMock.mockResolvedValue([]);
    readMock.mockResolvedValue([]);

    expect(await importSleepHistory(context)).toEqual({ found: 0, saved: 0 });
  });

  it("does not count a night the backend refused", async () => {
    sleepMock.mockResolvedValue([]);
    readMock.mockResolvedValue([session("2026-12-21"), session("2026-12-20")]);
    saveMock.mockResolvedValueOnce(new Error("refused"));
    jest.spyOn(console, "warn").mockImplementation(() => undefined);

    expect(await importSleepHistory(context)).toEqual({ found: 2, saved: 1 });
  });

  describe("importSleepFile", () => {
    it("takes the nights of the sessions from a year back, with no read of Health Connect", async () => {
      sleepMock.mockResolvedValue([]);

      const result = await importSleepFile([session("2026-12-21"), session("2026-03-01"), session("2025-11-01")], context);

      expect(FILE_DAYS).toBe(365);
      expect(sleepMock).toHaveBeenCalledWith("t", "2025-12-22", "2026-12-21");
      expect(readMock).not.toHaveBeenCalled();
      expect(result).toEqual({ found: 2, saved: 2 });
      expect(saveMock.mock.calls.map((call) => call[3]).sort()).toEqual(["2026-03-01", "2026-12-21"]);
    });

    it("leaves corrected nights alone like the Health Connect import", async () => {
      sleepMock.mockResolvedValue([stored("2026-12-21", { corrected: true, source: "MANUAL" })]);

      expect(await importSleepFile([session("2026-12-21")], context)).toEqual({ found: 1, saved: 0 });
      expect(saveMock).not.toHaveBeenCalled();
    });
  });
});
