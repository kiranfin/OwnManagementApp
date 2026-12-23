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
  latencyFromWatch,
  learnLatency,
  phoneComparison,
  phoneEstimate,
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
  phoneBedAt: null,
  phoneWakeAt: null,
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

    const fixed = correctedNight(base, "2026-12-20T23:00:00.000Z", "2026-12-21T06:00:00.000Z", "c2", 0);

    expect(fixed).toMatchObject({ asleepMin: 415, awakeMin: 5, corrected: true, source: "MANUAL" });
    expect(fixed.awakenings).toHaveLength(1);
  });

  it("makes manual and ignored nights that no estimate can replace", () => {
    expect(manualNight("2026-12-20T23:00:00.000Z", "2026-12-21T07:00:00.000Z", "c3")).toMatchObject({ asleepMin: 480, corrected: true, source: "MANUAL" });
    expect(ignoredNight(sample, "c4", 0)).toMatchObject({ corrected: true, ignored: true });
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

describe("phone estimate", () => {
  const detected = { asleepMin: 400, awakeMin: 0, awakenings: [], bedAt: Date.parse("2026-12-20T23:20:00.000Z"), confidence: "OK" as const, firstPackage: null, preSleepMin: 0, preSleepPackages: [], wakeAt: Date.parse("2026-12-21T06:10:00.000Z") };

  it("keeps the time the phone was put away, without the latency", () => {
    expect(phoneEstimate(detected, 20)).toEqual({ phoneBedAt: "2026-12-20T23:00:00.000Z", phoneWakeAt: "2026-12-21T06:10:00.000Z" });
  });

  it("carries the estimate into a correction, from the kept one or from a phone night", () => {
    const fromPhone = correctedNight(sample, "2026-12-20T23:00:00.000Z", "2026-12-21T06:00:00.000Z", "c2", 10);
    expect(fromPhone).toMatchObject({ phoneBedAt: "2026-12-20T22:20:00.000Z", phoneWakeAt: sample.wakeAt });

    const watch = night("2026-12-21", "2026-12-20T23:30:00.000Z", "2026-12-21T06:00:00.000Z", { phoneBedAt: "2026-12-20T23:00:00.000Z", phoneWakeAt: "2026-12-21T06:20:00.000Z", source: "HEALTH_CONNECT" });
    expect(correctedNight(watch, watch.bedAt, watch.wakeAt, "c3", 10)).toMatchObject({ phoneBedAt: "2026-12-20T23:00:00.000Z", phoneWakeAt: "2026-12-21T06:20:00.000Z" });
    expect(correctedNight(night("2026-12-21", watch.bedAt, watch.wakeAt, { source: "MANUAL" }), watch.bedAt, watch.wakeAt, "c4", 10).phoneBedAt).toBeUndefined();
  });
});

describe("phoneComparison", () => {
  const watch = (overrides: Partial<SleepNight> = {}) => night("2026-12-21", "2026-12-20T23:30:00.000Z", "2026-12-21T06:00:00.000Z", { phoneBedAt: "2026-12-20T23:10:00.000Z", phoneWakeAt: "2026-12-21T06:10:00.000Z", source: "HEALTH_CONNECT", ...overrides });

  it("says nothing for a phone night or without an estimate", () => {
    expect(phoneComparison(sample, 0)).toBeNull();
    expect(phoneComparison(watch({ phoneBedAt: null, phoneWakeAt: null }), 0)).toBeNull();
  });

  it("agrees when both ends are within half an hour, counting the latency", () => {
    expect(phoneComparison(watch(), 0)).toEqual({ agrees: true, text: "Uhr und Handy liegen nah beieinander" });
    expect(phoneComparison(watch({ phoneBedAt: "2026-12-20T22:50:00.000Z" }), 20)?.agrees).toBe(true);
    expect(phoneComparison(watch({ phoneBedAt: "2026-12-20T22:50:00.000Z" }), 0)?.agrees).toBe(false);
  });

  it("names both times when they differ, and who the other side is", () => {
    const result = phoneComparison(watch({ source: "MANUAL", wakeAt: "2026-12-21T07:00:00.000Z" }), 0);

    expect(result?.agrees).toBe(false);
    expect(result?.text).toMatch(/^Handy \d{2}:\d{2} bis \d{2}:\d{2}, Deine Zeiten \d{2}:\d{2} bis \d{2}:\d{2}$/);
  });
});

describe("latencyFromWatch", () => {
  /** A watch night whose sleep came `gapMin` minutes after the phone was put away. */
  const watchNight = (index: number, gapMin: number) => {
    const day = `2026-12-${String(10 + index).padStart(2, "0")}`;
    const away = Date.parse(`${day}T00:30:00.000Z`);
    return night(day, new Date(away + gapMin * 60_000).toISOString(), `${day}T07:00:00.000Z`, { phoneBedAt: new Date(away).toISOString(), phoneWakeAt: `${day}T07:00:00.000Z`, source: "HEALTH_CONNECT" });
  };

  it("needs three watch nights with a phone estimate", () => {
    expect(latencyFromWatch([watchNight(0, 20), watchNight(1, 20)], 0)).toBeNull();
    expect(latencyFromWatch([watchNight(0, 20), watchNight(1, 20), night("2026-12-14", "2026-12-14T00:00:00.000Z", "2026-12-14T07:00:00.000Z")], 0)).toBeNull();
  });

  it("takes the usual gap in steps of ten minutes", () => {
    expect(latencyFromWatch([watchNight(0, 20), watchNight(1, 25), watchNight(2, 18), watchNight(3, 22)], 0)).toBe(20);
  });

  it("leaves out nights where the estimate was far off", () => {
    expect(latencyFromWatch([watchNight(0, 10), watchNight(1, 10), watchNight(2, 10), watchNight(3, 200)], 0)).toBe(10);
  });

  it("does not change the setting for less than one step", () => {
    expect(latencyFromWatch([watchNight(0, 15), watchNight(1, 14), watchNight(2, 16)], 10)).toBeNull();
    expect(latencyFromWatch([watchNight(0, 10), watchNight(1, 10), watchNight(2, 10)], 10)).toBeNull();
  });

  it("caps the latency at 30 minutes and never goes below zero", () => {
    expect(latencyFromWatch([watchNight(0, 60), watchNight(1, 60), watchNight(2, 60)], 0)).toBe(30);
    expect(latencyFromWatch([watchNight(0, -20), watchNight(1, -20), watchNight(2, -20)], 20)).toBe(0);
  });
});
