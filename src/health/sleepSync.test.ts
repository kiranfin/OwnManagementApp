import { QueryClient } from "@tanstack/react-query";
import { nutritionApi } from "../api/nutrition.api";
import { SleepNight } from "../types";
import { DETECTION_VERSION } from "../utils/sleepDetect";
import { hasHealthPermissions, hasSleepPermission, readSleepSessions, readStepHours } from "./healthConnect";
import { removeNight, saveNight } from "./sleepSave";
import { syncSleep } from "./sleepSync";
import { hasUsageAccess, readAppLabels, readUsageEvents } from "./usageEvents";

const mockSetDetectionVersion = jest.fn();
let mockDetectionVersion = 1;

jest.mock("../api/nutrition.api", () => ({ nutritionApi: { sleep: jest.fn(), updateProfile: jest.fn() } }));
jest.mock("./healthConnect", () => ({ hasHealthPermissions: jest.fn(), hasSleepPermission: jest.fn(), readSleepSessions: jest.fn(), readStepHours: jest.fn() }));
jest.mock("./sleepSave", () => ({ removeNight: jest.fn(), saveNight: jest.fn() }));
jest.mock("./usageEvents", () => ({ hasUsageAccess: jest.fn(), readAppLabels: jest.fn(), readUsageEvents: jest.fn() }));
jest.mock("../store/toast.store", () => ({ showToast: jest.fn() }));
jest.mock("../store/sleep.store", () => ({ useSleepStore: { getState: () => ({ detectionVersion: mockDetectionVersion, setDetectionVersion: mockSetDetectionVersion }) } }));

const NOW = new Date(2026, 11, 21, 9, 0);
const local = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).getTime();
/** A use of the phone: unlock, an app, then screen off. */
const use = (start: number, end: number) => [
  { kind: "unlock" as const, pkg: null, t: start },
  { kind: "app" as const, pkg: "com.chat", t: start + 1 },
  { kind: "screenOff" as const, pkg: null, t: end }
];

function stored(day: string, overrides: Partial<SleepNight> = {}): SleepNight {
  return {
    asleepMin: 240,
    awakenings: [],
    awakeMin: 0,
    bedAt: new Date(local(19, 19)).toISOString(),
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
    wakeAt: new Date(local(19, 22, 40)).toISOString(),
    ...overrides
  };
}

const context = { profile: { sleepLatencyMin: 0, sleepSource: "AUTO" as const }, queryClient: new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } }), token: "t", userId: "u1" };

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  jest.clearAllMocks();
  mockDetectionVersion = 1;
  jest.mocked(nutritionApi.sleep).mockResolvedValue([]);
  jest.mocked(hasUsageAccess).mockReturnValue(true);
  jest.mocked(hasHealthPermissions).mockResolvedValue(false);
  jest.mocked(hasSleepPermission).mockResolvedValue(false);
  jest.mocked(readSleepSessions).mockResolvedValue([]);
  jest.mocked(readStepHours).mockResolvedValue([]);
  jest.mocked(readAppLabels).mockResolvedValue(new Map());
  jest.mocked(saveNight).mockResolvedValue(null);
  jest.mocked(removeNight).mockResolvedValue(null);
});

afterEach(() => jest.useRealTimers());

describe("syncSleep", () => {
  it("removes a stored phone night that the rules no longer find, an evening without the phone", async () => {
    // Night of the 20th: the phone rested from 19:00 to 22:40, but the rest of the night was in use.
    const events = [...use(local(19, 18), local(19, 19)), ...use(local(19, 22, 40), local(19, 23)), ...use(local(20, 2, 30), local(20, 3)), ...use(local(20, 3, 20), local(20, 3, 40))];
    jest.mocked(readUsageEvents).mockResolvedValue(events);
    jest.mocked(nutritionApi.sleep).mockResolvedValue([stored("2026-12-20")]);

    await syncSleep(context);

    expect(removeNight).toHaveBeenCalledTimes(1);
    expect(removeNight).toHaveBeenCalledWith(context.queryClient, "t", "u1", "2026-12-20");
    expect(saveNight).not.toHaveBeenCalled();
    expect(mockSetDetectionVersion).toHaveBeenCalledWith(DETECTION_VERSION);
  });

  it("keeps a stored night when the usage log has nothing for its window", async () => {
    jest.mocked(readUsageEvents).mockResolvedValue([]);
    jest.mocked(nutritionApi.sleep).mockResolvedValue([stored("2026-12-20")]);

    await syncSleep(context);

    expect(removeNight).not.toHaveBeenCalled();
  });

  it("does not look at old nights again once the rules were applied, except the last two", async () => {
    mockDetectionVersion = DETECTION_VERSION;
    const events = [...use(local(19, 18), local(19, 19)), ...use(local(19, 22, 40), local(19, 23))];
    jest.mocked(readUsageEvents).mockResolvedValue(events);
    jest.mocked(nutritionApi.sleep).mockResolvedValue([stored("2026-12-19")]);

    await syncSleep(context);

    expect(removeNight).not.toHaveBeenCalled();
    expect(mockSetDetectionVersion).not.toHaveBeenCalled();
  });

  it("sends a watch night with the phone's estimate next to it", async () => {
    const events = [...use(local(20, 21), local(20, 22, 50)), ...use(local(21, 6, 55), local(21, 7, 5))];
    jest.mocked(readUsageEvents).mockResolvedValue(events);
    jest.mocked(hasSleepPermission).mockResolvedValue(true);
    jest.mocked(readSleepSessions).mockResolvedValue([{ endTime: new Date(local(21, 6, 40)).toISOString(), startTime: new Date(local(20, 23, 30)).toISOString() }]);

    await syncSleep(context);

    const sent = jest.mocked(saveNight).mock.calls.find((call) => call[3] === "2026-12-21");
    expect(sent?.[4]).toMatchObject({ phoneBedAt: new Date(local(20, 22, 50)).toISOString(), phoneWakeAt: new Date(local(21, 6, 55)).toISOString(), source: "HEALTH_CONNECT" });
  });

  it("subtracts the sleep latency, so the estimate keeps the time the phone was put away", async () => {
    const events = [...use(local(20, 21), local(20, 22, 50)), ...use(local(21, 6, 55), local(21, 7, 5))];
    jest.mocked(readUsageEvents).mockResolvedValue(events);
    jest.mocked(hasSleepPermission).mockResolvedValue(true);
    jest.mocked(readSleepSessions).mockResolvedValue([{ endTime: new Date(local(21, 6, 40)).toISOString(), startTime: new Date(local(20, 23, 30)).toISOString() }]);

    await syncSleep({ ...context, profile: { sleepLatencyMin: 20, sleepSource: "AUTO" } });

    const sent = jest.mocked(saveNight).mock.calls.find((call) => call[3] === "2026-12-21");
    expect(sent?.[4].phoneBedAt).toBe(new Date(local(20, 22, 50)).toISOString());
  });

  it("sets the sleep latency from three watch nights that have a phone estimate", async () => {
    const events = [...use(local(20, 21), local(20, 22, 50)), ...use(local(21, 6, 55), local(21, 7, 5))];
    const watch = (day: string, away: number) => stored(day, { bedAt: new Date(away + 20 * 60_000).toISOString(), phoneBedAt: new Date(away).toISOString(), phoneWakeAt: stored(day).wakeAt, source: "HEALTH_CONNECT" });
    jest.mocked(readUsageEvents).mockResolvedValue(events);
    jest.mocked(hasSleepPermission).mockResolvedValue(true);
    jest.mocked(readSleepSessions).mockResolvedValue([{ endTime: new Date(local(21, 6, 40)).toISOString(), startTime: new Date(local(20, 23, 30)).toISOString() }]);
    jest.mocked(nutritionApi.sleep).mockResolvedValueOnce([]).mockResolvedValue([watch("2026-12-19", local(18, 23)), watch("2026-12-20", local(19, 23)), watch("2026-12-21", local(20, 23))]);
    jest.mocked(nutritionApi.updateProfile).mockResolvedValue({ computed: {}, profile: {}, saved: true } as Awaited<ReturnType<typeof nutritionApi.updateProfile>>);

    await syncSleep(context);

    expect(nutritionApi.updateProfile).toHaveBeenCalledWith("t", { sleepLatencyMin: 20 });
  });
});
