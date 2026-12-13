import { UniFeedStatus } from "../types";
import { failingFor, feedLine, REMINDER_OPTIONS, stampLabel } from "./uniFeeds";

const NOW = new Date(2026, 11, 14, 10, 0);

const feed = (overrides: Partial<UniFeedStatus> = {}): UniFeedStatus => ({
  failingSince: null,
  host: "ilias3.uni-stuttgart.de",
  lastError: null,
  lastEventCount: 31,
  lastSuccessAt: new Date(2026, 11, 14, 9, 40).toISOString(),
  source: "ILIAS",
  urlHint: "…7c21",
  ...overrides
});

describe("stampLabel", () => {
  it("shows the clock today, gestern for yesterday and the day before that", () => {
    expect(stampLabel(new Date(2026, 11, 14, 9, 40).toISOString(), NOW)).toBe("09:40");
    expect(stampLabel(new Date(2026, 11, 13, 7, 40).toISOString(), NOW)).toBe("gestern 07:40");
    expect(stampLabel(new Date(2026, 11, 7, 7, 40).toISOString(), NOW)).toMatch(/^Mo, 7\. Dez\.? 07:40$/);
  });
});

describe("failingFor", () => {
  it("is null while the feed works", () => {
    expect(failingFor(feed(), NOW)).toBeNull();
  });

  it("counts hours, then days", () => {
    expect(failingFor(feed({ failingSince: new Date(2026, 11, 14, 9, 30).toISOString() }), NOW)).toBe("gerade eben");
    expect(failingFor(feed({ failingSince: new Date(2026, 11, 13, 8, 0).toISOString() }), NOW)).toBe("26 Std.");
    expect(failingFor(feed({ failingSince: new Date(2026, 11, 10, 8, 0).toISOString() }), NOW)).toBe("4 Tage");
  });
});

describe("feedLine", () => {
  it("reports the stand and the count of a working feed", () => {
    expect(feedLine(feed(), NOW)).toEqual({ failed: false, text: "Stand 09:40, 31 Einträge" });
    expect(feedLine(feed({ lastEventCount: 1 }), NOW).text).toBe("Stand 09:40, 1 Eintrag");
  });

  it("names the last success of a failing feed", () => {
    const failing = feed({ failingSince: new Date(2026, 11, 13, 8, 0).toISOString(), lastSuccessAt: new Date(2026, 11, 13, 7, 40).toISOString() });

    expect(feedLine(failing, NOW)).toEqual({ failed: true, text: "Letzter Erfolg gestern 07:40" });
  });

  it("says so when nothing was read yet", () => {
    expect(feedLine(feed({ lastSuccessAt: null }), NOW).text).toBe("Noch nicht synchronisiert");
    expect(feedLine(feed({ failingSince: NOW.toISOString(), lastSuccessAt: null }), NOW).failed).toBe(true);
  });
});

describe("REMINDER_OPTIONS", () => {
  it("offers the four reminders of the backend, the evening before first", () => {
    expect(REMINDER_OPTIONS.map((option) => option.value)).toEqual(["EVENING_BEFORE", "DAY_BEFORE", "THREE_HOURS", "OFF"]);
  });
});
