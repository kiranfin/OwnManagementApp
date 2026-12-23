import type { UsageEvent } from "../../modules/usage-events";
import { detectNight, MIN_NIGHT_MIN, nightWindow, UNSURE_STEPS_PER_HOUR, phoneUseIntervals } from "./sleepDetect";

const TZ = 60;
/** Local time in a zone one hour east of UTC. Day 20 is the evening, day 21 the morning. */
const at = (day: number, hour: number, minute = 0) => Date.UTC(2026, 11, day, hour - 1, minute);
const WINDOW = { from: at(20, 18), to: at(21, 14) };

const unlock = (t: number): UsageEvent => ({ kind: "unlock", pkg: null, t });
const off = (t: number): UsageEvent => ({ kind: "screenOff", pkg: null, t });
const on = (t: number): UsageEvent => ({ kind: "screenOn", pkg: null, t });
const app = (t: number, pkg: string): UsageEvent => ({ kind: "app", pkg, t });

/** A use of the phone: unlock, an app, then screen off. */
const phoneUse = (start: number, end: number, pkg = "com.chat"): UsageEvent[] => [unlock(start), app(start + 1, pkg), off(end)];

const detect = (events: UsageEvent[], extra: Partial<Parameters<typeof detectNight>[0]> = {}) =>
  detectNight({ events, latencyMin: 0, steps: [], tzOffsetMin: TZ, ...WINDOW, ...extra });

const evening = phoneUse(at(20, 21), at(20, 22, 50));
const morning = phoneUse(at(21, 6, 55), at(21, 7, 5), "com.clock");

describe("detectNight", () => {
  it("takes the longest gap without real use as the night", () => {
    const night = detect([...evening, ...morning]);

    expect(night).toMatchObject({ asleepMin: 485, awakeMin: 0, bedAt: at(20, 22, 50), confidence: "OK", wakeAt: at(21, 6, 55) });
  });

  it("ignores a screen that only lit up for a notification", () => {
    const blips = [on(at(21, 2)), off(at(21, 2, 1)), on(at(21, 4)), off(at(21, 4, 1))];

    expect(detect([...evening, ...blips, ...morning])).toMatchObject({ awakeMin: 0, wakeAt: at(21, 6, 55) });
  });

  it("keeps a short use inside the night as an awakening", () => {
    const night = detect([...evening, ...phoneUse(at(21, 3, 10), at(21, 3, 15)), ...morning]);

    expect(night).toMatchObject({ asleepMin: 480, awakeMin: 5, bedAt: at(20, 22, 50), wakeAt: at(21, 6, 55) });
    expect(night?.awakenings).toEqual([{ at: at(21, 3, 10), min: 5 }]);
  });

  it("ends the night at a long use and takes the longer piece", () => {
    const night = detect([...evening, ...phoneUse(at(21, 3), at(21, 3, 20)), ...morning]);

    expect(night).toMatchObject({ bedAt: at(20, 22, 50), wakeAt: at(21, 3) });
  });

  it("does not stretch the night over a check before the real bedtime", () => {
    const events = [...phoneUse(at(20, 21), at(20, 21, 5)), ...phoneUse(at(20, 23, 30), at(20, 23, 35)), ...morning];

    expect(detect(events)).toMatchObject({ awakeMin: 0, bedAt: at(20, 23, 35) });
  });

  it("does not take an evening without the phone for sleep", () => {
    // 19:00 to 23:00 without the phone is the longest gap, but the real night (phone in use until 00:30 and again at 04:00) is shorter.
    const events = [...phoneUse(at(20, 18), at(20, 19)), ...phoneUse(at(20, 23), at(21, 0, 30)), ...phoneUse(at(21, 4), at(21, 4, 20)), ...morning];

    expect(detect(events)).toMatchObject({ bedAt: at(21, 0, 30), wakeAt: at(21, 4) });
  });

  it("has no night when only the evening was quiet", () => {
    expect(detect([...phoneUse(at(20, 18), at(20, 19)), ...phoneUse(at(20, 22, 40), at(20, 23)), ...phoneUse(at(21, 2, 30), at(21, 3)), ...phoneUse(at(21, 3, 20), at(21, 3, 40))])).toBeNull();
  });

  it("takes a night that starts after 03:00", () => {
    // The real night of 2026-12-22: on the phone until 03:37, screen lit up by notifications in the morning, up at 10:24.
    const lateEvening = [...phoneUse(at(21, 0, 6), at(21, 0, 8)), ...phoneUse(at(21, 1, 7), at(21, 2, 49)), ...phoneUse(at(21, 3, 5), at(21, 3, 37))];
    const blips = [on(at(21, 7, 9)), off(at(21, 7, 10)), on(at(21, 9, 20)), off(at(21, 9, 21))];

    expect(detect([...lateEvening, ...blips, ...phoneUse(at(21, 10, 24), at(21, 11))])).toMatchObject({ asleepMin: 407, bedAt: at(21, 3, 37), wakeAt: at(21, 10, 24) });
  });

  it("accepts a start until the core of the night is over", () => {
    const nightFrom = (hour: number, minute: number) => detect([...phoneUse(at(21, 1), at(21, hour, minute)), ...phoneUse(at(21, 12), at(21, 12, 10))]);

    expect(nightFrom(3, 0)).toMatchObject({ bedAt: at(21, 3), wakeAt: at(21, 12) });
    expect(nightFrom(5, 59)).toMatchObject({ bedAt: at(21, 5, 59), wakeAt: at(21, 12) });
    expect(nightFrom(6, 0)).toBeNull();
  });

  it("keeps the night of an early riser who leaves the phone alone afterwards", () => {
    const events = [...evening, ...phoneUse(at(21, 5, 10), at(21, 5, 30)), ...phoneUse(at(21, 10), at(21, 10, 10))];

    expect(detect(events)).toMatchObject({ bedAt: at(20, 22, 50), wakeAt: at(21, 5, 10) });
  });

  it("has no night when the longest gap is under three hours", () => {
    const events = [...phoneUse(at(20, 21), at(20, 23)), ...phoneUse(at(21, 1, 30), at(21, 1, 50)), ...phoneUse(at(21, 3, 30), at(21, 3, 40))];

    expect(MIN_NIGHT_MIN).toBe(180);
    expect(detect(events)).toBeNull();
  });

  it("has no night without use on both sides", () => {
    expect(detect(morning)).toBeNull();
    expect(detect(evening)).toBeNull();
    expect(detect([])).toBeNull();
  });

  it("takes the sleep latency off the night", () => {
    const night = detect([...evening, ...morning], { latencyMin: 20 });

    expect(night).toMatchObject({ asleepMin: 465, bedAt: at(20, 23, 10) });
  });

  it("marks a night with a lot of steps in one hour as unsure but keeps it", () => {
    const quiet = [{ start: at(21, 1), steps: 20 }];
    const busy = [{ start: at(21, 3), steps: UNSURE_STEPS_PER_HOUR + 1 }];

    expect(detect([...evening, ...morning], { steps: quiet })?.confidence).toBe("OK");
    expect(detect([...evening, ...morning], { steps: busy })).toMatchObject({ confidence: "UNSURE", wakeAt: at(21, 6, 55) });
  });

  it("ignores steps of an hour that is not fully inside the night", () => {
    const walkToBed = [{ start: at(20, 22), steps: 400 }];

    expect(detect([...evening, ...morning], { steps: walkToBed })?.confidence).toBe("OK");
  });

  it("adds the minutes of use and the top apps of the hour before the night", () => {
    const events = [unlock(at(20, 21, 40)), app(at(20, 21, 40), "com.video"), app(at(20, 22, 20), "com.chat"), app(at(20, 22, 40), "com.video"), off(at(20, 22, 50)), ...morning];
    const night = detect(events);

    expect(night?.preSleepMin).toBe(60);
    expect(night?.preSleepPackages).toEqual([
      { min: 40, pkg: "com.video" },
      { min: 20, pkg: "com.chat" }
    ]);
  });

  it("reports the first app after waking", () => {
    expect(detect([...evening, ...morning])?.firstPackage).toBe("com.clock");
  });

  it("does not count the system interface as use", () => {
    const events = [...evening, app(at(21, 2), "com.android.systemui"), ...morning];

    expect(detect(events)).toMatchObject({ awakeMin: 0, wakeAt: at(21, 6, 55) });
  });
});

describe("phoneUseIntervals", () => {
  it("merges overlapping uses and clips them to the window", () => {
    const events = [unlock(at(20, 17)), app(at(20, 18, 10), "com.chat"), unlock(at(20, 18, 20)), off(at(20, 18, 30))];

    expect(phoneUseIntervals(events, WINDOW.from, WINDOW.to)).toEqual([{ end: at(20, 18, 30), start: WINDOW.from }]);
  });
});

describe("nightWindow", () => {
  it("runs from 18:00 the evening before to 14:00 of the wake day", () => {
    const window = nightWindow("2026-12-21");

    expect(new Date(window.from).getHours()).toBe(18);
    expect(new Date(window.from).getDate()).toBe(20);
    expect(new Date(window.to).getHours()).toBe(14);
    expect(new Date(window.to).getDate()).toBe(21);
  });
});
