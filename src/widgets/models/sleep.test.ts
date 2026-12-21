import { SleepNight } from "../../types";
import { buildSleepView } from "./sleep";

const now = new Date(2026, 11, 21, 9, 30);

function night(day: string, asleepMin: number, extra: Partial<SleepNight> = {}): SleepNight {
  const wake = new Date(`${day}T06:50:00`);
  return {
    asleepMin,
    awakenings: [],
    awakeMin: 0,
    bedAt: new Date(wake.getTime() - (asleepMin + 10) * 60_000).toISOString(),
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
    wakeAt: wake.toISOString(),
    ...extra
  };
}

describe("buildSleepView", () => {
  it("returns null without a night, ignored nights do not count", () => {
    expect(buildSleepView([], 480, now)).toBeNull();
    expect(buildSleepView([night("2026-12-21", 450, { ignored: true })], 480, now)).toBeNull();
  });

  it("describes the night of today against the goal", () => {
    const view = buildSleepView([night("2026-12-21", 445, { awakeMin: 20 })], 480, now);

    expect(view).toMatchObject({ asleep: "7 h 25 min", awake: "20 min wach", caption: "Letzte Nacht", goalLine: "35 min unter dem Ziel", percent: "93 %", share: 93 });
    expect(view?.times).toMatch(/^\d{2}:\d{2} bis 06:50$/);
  });

  it("names the weekday while the night of today is not worked out yet", () => {
    const view = buildSleepView([night("2026-12-20", 480)], 480, now);

    expect(view?.caption).toBe("Nacht auf Sonntag");
    expect(view?.goalLine).toBe("Genau im Ziel");
    expect(view?.awake).toBe("Ohne Wachphasen");
  });

  it("caps the bar at the goal and marks good nights in the week", () => {
    const view = buildSleepView([night("2026-12-19", 300), night("2026-12-20", 500), night("2026-12-21", 540)], 480, now);

    expect(view?.share).toBe(100);
    expect(view?.percent).toBe("113 %");
    expect(view?.week).toHaveLength(7);
    expect(view?.week[6]).toMatchObject({ current: true, reached: true, value: 540 });
    expect(view?.week[4]).toMatchObject({ reached: false, value: 300 });
    expect(view?.week[0]).toMatchObject({ reached: false, value: 0 });
    expect(view?.average).toBe("Schnitt 7 h 27 min");
    expect(view?.rhythm).toBe("Unregelmäßig");
  });

  it("asks for more nights before it judges the rhythm", () => {
    expect(buildSleepView([night("2026-12-21", 450)], 480, now)?.rhythm).toBe("Noch zu wenige Nächte");
  });
});
