import type { RawBrushRecord } from "../../modules/toothbrush";
import { decodeBrushRecord, parseBrushRecord } from "./brushRecord";

/** The eight records published in https://github.com/thomasgregg/oralb-ha/issues/93 with their decoded values. */
const PUBLISHED: [hex: string, sessionId: number, durationSec: number, mode: number, battery: number, lowSec: number][] = [
  ["226f5924b00678802e000000d6010000000101005a", 1712, 46, 0, 90, 47],
  ["226f5924b00678803200000010020000000505005a", 1712, 50, 0, 90, 53],
  ["7f245924af067880820000001e0505060001010124", 1711, 130, 1, 36, 131],
  ["8f625524ae06f0808c000000c6050405000e0e002d", 1710, 140, 0, 45, 148],
  ["97595524ad06788047000000d30204050001010031", 1709, 71, 0, 49, 72],
  ["b6125424ac06788022000000620104050001010033", 1708, 34, 0, 51, 35],
  ["e20f5424ab06788024000000710105060001010034", 1707, 36, 0, 52, 37],
  ["97ac5a24aa0678802000000051010305000101002c", 1706, 32, 0, 44, 34]
];

/** A uint32 as the brush sends it, lowest byte first. */
const hexLong = (value: number) => [0, 8, 16, 24].map((shift) => ((value >>> shift) & 0xff).toString(16).padStart(2, "0")).join("");

const START = 0x24596f22;
const READ_AT = new Date(2026, 11, 28, 22, 43).getTime();
const raw = (patch: Partial<RawBrushRecord> = {}): RawBrushRecord => ({
  brushId: "a1b2c3",
  // Two minutes after the start on the clock of the brush.
  clock: hexLong(START + 120),
  info: "360958",
  key: "k1",
  readAt: READ_AT,
  record: PUBLISHED[0][0],
  ...patch
});

describe("parseBrushRecord", () => {
  it.each(PUBLISHED)("reads %s", (hex, sessionId, durationSec, mode, batteryEnd, lowPressureSec) => {
    expect(parseBrushRecord(hex)).toMatchObject({ batteryEnd, durationSec, highPressureSec: 0, lowPressureSec, mode, sessionId });
  });

  it("reads the 23 bytes of protocol 8 and 9 like the 21 of protocol 7", () => {
    expect(parseBrushRecord(`${PUBLISHED[2][0]}0000`)).toEqual(parseBrushRecord(PUBLISHED[2][0]));
  });

  it("reads the pressure in millinewton", () => {
    expect(parseBrushRecord(PUBLISHED[2][0])).toMatchObject({ avgPressureMn: 500, maxPressureMn: 600, start: 0x2459247f });
  });

  it("treats an empty or short record as nothing", () => {
    expect(parseBrushRecord("ff".repeat(21))).toBeNull();
    expect(parseBrushRecord("00".repeat(21))).toBeNull();
    expect(parseBrushRecord("44".repeat(23))).toBeNull();
    expect(parseBrushRecord("226f5924")).toBeNull();
  });
});

describe("decodeBrushRecord", () => {
  it("builds a brushing that started as long ago as the clock of the brush says", () => {
    expect(decodeBrushRecord(raw())).toEqual({
      input: {
        avgPressureMn: 0,
        batteryEnd: 90,
        clientId: `brush-a1b2c3-${START}-1712`,
        day: "2026-12-28",
        durationSec: 46,
        highPressureSec: 0,
        lowPressureSec: 47,
        maxPressureMn: 0,
        mode: 0,
        source: "BRUSH",
        startedAt: new Date(READ_AT - 120_000).toISOString()
      },
      status: "session"
    });
  });

  it("counts a brushing before 05:00 for the day before", () => {
    const decoded = decodeBrushRecord(raw({ readAt: new Date(2026, 11, 29, 4, 30).getTime() }));

    expect(decoded.status === "session" && decoded.input.day).toBe("2026-12-28");
  });

  it("skips runs under 30 seconds, old ones and ones from the future", () => {
    const short = "226f5924b00678801d000000d6010000000101005a";

    expect(decodeBrushRecord(raw({ record: short })).status).toBe("skipped");
    expect(decodeBrushRecord(raw({ clock: hexLong(START - 10) })).status).toBe("skipped");
    expect(decodeBrushRecord(raw({ clock: hexLong(START + 31 * 24 * 60 * 60) })).status).toBe("skipped");
    expect(decodeBrushRecord(raw({ record: "ff".repeat(21) })).status).toBe("skipped");
  });

  it("keeps the record of a protocol it does not know", () => {
    expect(decodeBrushRecord(raw({ info: "360658" })).status).toBe("unsupported");
    expect(decodeBrushRecord(raw({ info: "" })).status).toBe("unsupported");
  });
});
