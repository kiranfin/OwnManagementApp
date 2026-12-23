import * as DocumentPicker from "expo-document-picker";
import { SleepFileError } from "../utils/sleepCsv";
import { pickSleepSessions } from "./sleepFile";

jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));

const pickMock = jest.mocked(DocumentPicker.getDocumentAsync);
const CSV = ["note,1,2", "start_time,end_time,time_offset", "2026-12-20 22:00:00.000,2026-12-21 05:00:00.000,UTC+0100"].join("\n");

function pick(uri: string): Awaited<ReturnType<typeof DocumentPicker.getDocumentAsync>> {
  return { assets: [{ lastModified: 0, name: "sleep.csv", uri }], canceled: false };
}

beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = jest.fn().mockResolvedValue({ text: () => Promise.resolve(CSV) });
});

describe("pickSleepSessions", () => {
  it("reads the picked file and returns its sessions", async () => {
    pickMock.mockResolvedValue(pick("file:///cache/sleep.csv"));

    expect(await pickSleepSessions()).toEqual([{ endTime: "2026-12-21T05:00:00.000Z", startTime: "2026-12-20T22:00:00.000Z" }]);
    expect(globalThis.fetch).toHaveBeenCalledWith("file:///cache/sleep.csv");
    expect(pickMock).toHaveBeenCalledWith(expect.objectContaining({ copyToCacheDirectory: true }));
  });

  it("returns null when the picker is closed", async () => {
    pickMock.mockResolvedValue({ assets: null, canceled: true });

    expect(await pickSleepSessions()).toBeNull();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("passes on the error of a file that is no sleep export", async () => {
    pickMock.mockResolvedValue(pick("file:///cache/steps.csv"));
    globalThis.fetch = jest.fn().mockResolvedValue({ text: () => Promise.resolve("date,steps\n2026-12-20,4000") });

    await expect(pickSleepSessions()).rejects.toBeInstanceOf(SleepFileError);
  });
});
