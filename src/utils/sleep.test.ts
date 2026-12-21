import { SleepNight } from "../types";
import {
  alarmNote,
  clockToIso,
  isoToClock,
  averageAsleep,
  bedtimeSpread,
  correctedNight,
  formatDuration,
  formatMinuteOfDay,
  goalGapLabel,
  ignoredNight,
  learnLatency,
  manualNight,
  regularityLabel,
  sleepByDay,
  sleepDebt,
  sleepTone,
  toNightInput
} from "./sleep";

const night = (day: string, bed: string, wake: string, overrides: Partial<SleepNight> = {}): SleepNight => ({
  asleepMin: Math.round((Date.parse(wake) - Date.parse(bed)) / 60_000),
  awakenings: [],
  awakeMin: 0,
  bedAt: bed,
  confidence: "OK",
  corrected: false,
  day,
  firstApp: null,
  ignored: false,
  preSleepApps: null,
  preSleepMin: null,
  source: "PHONE",
  stages: null,
  wakeAt: wake,
  ...overrides
});

const sample = night("2026-12-21", "2026-12-20T22:30:00.000Z", "2026-12-21T06:00:00.000Z");

describe("formatDuration", () => {
  it("writes hours and minutes", () => {
    expect(formatDuration(445)).toBe("7 h 25 min");
    expect(formatDuration(420)).toBe("7 h");
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(-5)).toBe("0 min");
  });
});

describe("goal helpers", () => {
  it("tones a night by its share of the goal", () => {
    expect(sleepTone(450, 480)).toBe("good");
    expect(sleepTone(380, 480)).toBe("fair");
    expect(sleepTone(300, 480)).toBe("short");
  });

  it("says how far a night is from the goal", () => {
    expect(goalGapLabel(450, 480)).toBe("30 min unter dem Ziel");
    expect(goalGapLabel(480, 480)).toBe("Genau im Ziel");
    expect(goalGapLabel(500, 480)).toBe("20 min über dem Ziel");
  });

  it("adds up the debt without paying it back with longer nights", () => {
    const byDay = sleepByDay([night("2026-12-20", "a", "b", { asleepMin: 400 }), night("2026-12-21", "a", "b", { asleepMin: 520 })]);

    expect(sleepDebt(byDay, ["2026-12-19", "2026-12-20", "2026-12-21"], 480)).toBe(80);
  });
});

describe("sleepByDay and averages", () => {
  it("leaves ignored nights out", () => {
    const byDay = sleepByDay([sample, night("2026-12-20", "a", "b", { ignored: true })]);

    expect([...byDay.keys()]).toEqual(["2026-12-21"]);
  });

  it("averages only the days that have a night", () => {
    const byDay = sleepByDay([night("2026-12-20", "a", "b", { asleepMin: 400 }), night("2026-12-21", "a", "b", { asleepMin: 440 })]);

    expect(averageAsleep(byDay, ["2026-12-19", "2026-12-20", "2026-12-21"])).toBe(420);
    expect(averageAsleep(byDay, ["2026-12-01"])).toBeNull();
  });
});

describe("regularity", () => {
  const at = (hour: number, minute: number) => new Date(2026, 11, 20, hour, minute).toISOString();

  it("measures the spread of the bedtimes across midnight", () => {
    const steady = [at(23, 30), new Date(2026, 11, 21, 0, 30).toISOString(), at(23, 45)].map((bed) => night("d", bed, bed));

    expect(bedtimeSpread(steady)).toBeLessThan(30);
    expect(regularityLabel(bedtimeSpread(steady))).toBe("Sehr regelmäßig");
  });

  it("needs three nights", () => {
    expect(bedtimeSpread([sample, sample])).toBeNull();
    expect(regularityLabel(null)).toBe("Noch zu wenige Nächte");
    expect(regularityLabel(45)).toBe("Ziemlich regelmäßig");
    expect(regularityLabel(90)).toBe("Unregelmäßig");
  });

  it("formats minutes of the day", () => {
    expect(formatMinuteOfDay(23 * 60 + 5)).toBe("23:05");
    expect(formatMinuteOfDay(25 * 60)).toBe("01:00");
  });
});

describe("alarmNote", () => {
  const wake = "2026-12-21T06:00:00.000Z";

  it("compares the wake time with the alarm", () => {
    expect(alarmNote(wake, Date.parse(wake) - 6 * 60_000)).toBe("6 min nach dem Wecker");
    expect(alarmNote(wake, Date.parse(wake) + 15 * 60_000)).toBe("15 min vor dem Wecker");
    expect(alarmNote(wake, Date.parse(wake))).toBe("Zur Weckzeit");
  });

  it("says nothing without an alarm or with one far away", () => {
    expect(alarmNote(wake, null)).toBeNull();
    expect(alarmNote(wake, Date.parse(wake) + 5 * 3_600_000)).toBeNull();
  });
});

describe("building nights to send", () => {
  it("turns a detection into the stored shape with app names", () => {
    const input = toNightInput(
      { asleepMin: 400, awakeMin: 5, awakenings: [{ at: 1_000_000, min: 5 }], bedAt: 0, confidence: "OK", firstPackage: "com.clock", preSleepMin: 40, preSleepPackages: [{ min: 30, pkg: "com.video" }], wakeAt: 3_600_000 },
      new Map([["com.video", "Videos"]]),
      "c1"
    );

    expect(input).toMatchObject({ clientId: "c1", firstApp: "com.clock", preSleepApps: [{ label: "Videos", min: 30 }], source: "PHONE" });
    expect(input.awakenings).toEqual([{ at: new Date(1_000_000).toISOString(), min: 5 }]);
  });

  it("recomputes sleep time for corrected times and drops awakenings outside", () => {
    const base = night("2026-12-21", "2026-12-20T22:00:00.000Z", "2026-12-21T06:00:00.000Z", {
      awakenings: [{ at: "2026-12-20T22:30:00.000Z", min: 10 }, { at: "2026-12-21T03:00:00.000Z", min: 5 }]
    });

    const fixed = correctedNight(base, "2026-12-20T23:00:00.000Z", "2026-12-21T06:00:00.000Z", "c2");

    expect(fixed).toMatchObject({ asleepMin: 415, awakeMin: 5, corrected: true, source: "MANUAL" });
    expect(fixed.awakenings).toHaveLength(1);
  });

  it("makes manual and ignored nights that no estimate can replace", () => {
    expect(manualNight("2026-12-20T23:00:00.000Z", "2026-12-21T07:00:00.000Z", "c3")).toMatchObject({ asleepMin: 480, corrected: true, source: "MANUAL" });
    expect(ignoredNight(sample, "c4")).toMatchObject({ corrected: true, ignored: true });
  });
});

describe("learnLatency", () => {
  const away = "2026-12-20T22:30:00.000Z";

  it("keeps the first value and takes it on the second equal one", () => {
    const first = learnLatency(null, away, "2026-12-20T22:50:00.000Z");
    expect(first).toEqual({ latency: null, remember: 20 });

    expect(learnLatency(first.remember, away, "2026-12-20T22:52:00.000Z")).toEqual({ latency: 20, remember: 20 });
  });

  it("does not learn when the values differ, and clamps to the allowed range", () => {
    expect(learnLatency(10, away, "2026-12-20T22:50:00.000Z").latency).toBeNull();
    expect(learnLatency(null, away, "2026-12-20T20:00:00.000Z").remember).toBe(0);
    expect(learnLatency(null, away, "2026-12-21T01:00:00.000Z").remember).toBe(30);
  });
});

describe("clock helpers", () => {
  it("reads a local time of day", () => {
    expect(isoToClock(new Date(2026, 11, 20, 23, 10).toISOString())).toBe("23:10");
  });

  it("puts an evening bedtime on the day before and a night bedtime or wake time on the wake day", () => {
    const local = (iso: string) => new Date(iso);

    expect(local(clockToIso("2026-12-21", "23:10", "bed")).getDate()).toBe(20);
    expect(local(clockToIso("2026-12-21", "00:40", "bed")).getDate()).toBe(21);
    expect(local(clockToIso("2026-12-21", "06:55", "wake")).getDate()).toBe(21);
    expect(isoToClock(clockToIso("2026-12-21", "06:55", "wake"))).toBe("06:55");
  });
});
