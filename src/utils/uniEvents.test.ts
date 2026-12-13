import { UniEvent, UniFeedStatus } from "../types";
import { eventSubtitle, eventTile, semesterLabel, standLabel, weekLabel } from "./uniEvents";

function event(overrides: Partial<UniEvent> = {}): UniEvent {
  return {
    abbreviation: "LIN",
    color: "TEAL",
    courseId: "c1",
    endAt: "2026-12-14T18:00:00Z",
    groupName: null,
    id: "e1",
    kind: "SEMINAR",
    location: "V 57.06",
    possibleDeadline: false,
    source: "CAMPUS",
    startAt: "2026-12-14T16:30:00Z",
    title: "UNIX/Linux",
    topic: null,
    ...overrides
  };
}

describe("eventSubtitle", () => {
  it("joins kind, room and the ILIAS topic", () => {
    expect(eventSubtitle(event({ topic: "Übung 02" }))).toBe('Seminar, V 57.06, "Übung 02"');
  });

  it("puts the group behind the kind and marks a possible deadline", () => {
    expect(eventSubtitle(event({ groupName: "Gruppe 04", kind: "EXERCISE", location: null, possibleDeadline: true }))).toBe("Übung Gruppe 04, mögliche Frist");
  });
});

describe("eventTile", () => {
  it("falls back to a gray question mark for a date without a course", () => {
    expect(eventTile(event({ abbreviation: null, color: null }))).toEqual({ abbreviation: "?", color: "STONE" });
    expect(eventTile(event())).toEqual({ abbreviation: "LIN", color: "TEAL" });
  });
});

describe("weekLabel", () => {
  it("names the week inside one month and across two", () => {
    expect(weekLabel(new Date(2026, 11, 14))).toBe("14. bis 20. Dez.");
    expect(weekLabel(new Date(2026, 11, 28))).toBe("28. Dez. bis 3. Jan.");
  });
});

describe("semesterLabel", () => {
  it("is the winter semester from October to March and the summer semester in between", () => {
    expect(semesterLabel(new Date(2026, 11, 14))).toBe("WS 26/27");
    expect(semesterLabel(new Date(2027, 1, 10))).toBe("WS 26/27");
    expect(semesterLabel(new Date(2027, 3, 20))).toBe("SS 27");
    expect(semesterLabel(new Date(2026, 9, 1))).toBe("WS 26/27");
  });
});

describe("standLabel", () => {
  const feed = (source: UniFeedStatus["source"], lastSuccessAt: string | null): UniFeedStatus => ({
    failingSince: null,
    host: "x",
    lastError: null,
    lastEventCount: 1,
    lastSuccessAt,
    source,
    urlHint: "…a3f9"
  });
  const now = new Date(2026, 11, 14, 12, 0);

  it("shows the oldest read of all feeds", () => {
    const newer = new Date(2026, 11, 14, 9, 40).toISOString();
    const older = new Date(2026, 11, 14, 7, 5).toISOString();

    expect(standLabel([feed("CAMPUS", newer), feed("ILIAS", older)], now)).toBe("Stand 07:05");
  });

  it("says so while a feed was never read", () => {
    expect(standLabel([feed("CAMPUS", new Date(2026, 11, 14, 9, 40).toISOString()), feed("ILIAS", null)], now)).toBe("Noch nicht synchronisiert");
    expect(standLabel([], now)).toBe("Noch nicht synchronisiert");
  });
});
