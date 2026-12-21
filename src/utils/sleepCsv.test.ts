import { parseSamsungSleepCsv, SleepFileError } from "./sleepCsv";

const NOTE = "com.samsung.shealth.sleep,6314009,3";
const HEADER = "original_bed_time,sleep_duration,com.samsung.health.sleep.start_time,com.samsung.health.sleep.end_time,time_offset,datauuid";

describe("parseSamsungSleepCsv", () => {
  it("reads the sessions after the note line, with times in UTC when there is a time offset", () => {
    const text = [NOTE, HEADER, "2026-12-20 23:00:00.000,420,2026-12-20 22:30:00.000,2026-12-21 05:45:00.000,UTC+0100,a", "2026-12-19 23:00:00.000,400,2026-12-19 22:10:00.000,2026-12-20 05:00:00.000,UTC+0100,b"].join("\n");

    expect(parseSamsungSleepCsv(text)).toEqual([
      { endTime: "2026-12-21T05:45:00.000Z", startTime: "2026-12-20T22:30:00.000Z" },
      { endTime: "2026-12-20T05:00:00.000Z", startTime: "2026-12-19T22:10:00.000Z" }
    ]);
  });

  it("takes the plain start_time and end_time columns of newer exports and ignores the original bed time", () => {
    const text = ["sleep,1,2", "original_bed_time,start_time,end_time,time_offset", "2026-12-20 20:00:00.000,2026-12-20 22:30:00.000,2026-12-21 06:00:00.000,UTC+0100"].join("\r\n");

    expect(parseSamsungSleepCsv(text)).toEqual([{ endTime: "2026-12-21T06:00:00.000Z", startTime: "2026-12-20T22:30:00.000Z" }]);
  });

  it("reads the times as the phone's local time when the file has no time offset", () => {
    const text = ["start_time,end_time", "2026-12-20 23:00:00,2026-12-21 06:30:00"].join("\n");

    expect(parseSamsungSleepCsv(text)).toEqual([{ endTime: new Date(2026, 11, 21, 6, 30).toISOString(), startTime: new Date(2026, 11, 20, 23, 0).toISOString() }]);
  });

  it("copes with a byte order mark and quoted cells", () => {
    const text = `\uFEFF"start_time","end_time","time_offset"\n"2026-12-20 22:00:00.000","2026-12-21 05:00:00.000","UTC+0100"`;

    expect(parseSamsungSleepCsv(text)).toEqual([{ endTime: "2026-12-21T05:00:00.000Z", startTime: "2026-12-20T22:00:00.000Z" }]);
  });

  it("skips rows with a missing time, an end before the start or an impossible length", () => {
    const text = [HEADER, ",,,,,", "x,0,2026-12-20 22:00:00.000,,UTC+0100,a", "x,0,2026-12-21 05:00:00.000,2026-12-20 22:00:00.000,UTC+0100,b", "x,0,2026-12-01 05:00:00.000,2026-12-03 05:00:00.000,UTC+0100,c", "x,0,2026-12-20 22:00:00.000,2026-12-21 05:00:00.000,UTC+0100,d"].join("\n");

    expect(parseSamsungSleepCsv(text)).toHaveLength(1);
  });

  it("explains a file that is no sleep export", () => {
    expect(() => parseSamsungSleepCsv("date,steps\n2026-12-20,4000")).toThrow(SleepFileError);
    expect(() => parseSamsungSleepCsv("date,steps\n2026-12-20,4000")).toThrow("keine Schlafdatei");
  });

  it("explains a ZIP file and a file without rows", () => {
    expect(() => parseSamsungSleepCsv("PK\u0003\u0004garbage")).toThrow("ZIP");
    expect(() => parseSamsungSleepCsv(`${NOTE}\n${HEADER}\n`)).toThrow("keine Schlafzeiten");
  });
});
