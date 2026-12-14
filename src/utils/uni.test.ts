import { UniFeedStatus, UniIliasLink } from "../types";
import {
  countdownLabel,
  groupByDay,
  groupLinks,
  iliasUrl,
  linkSummary,
  sectionOf,
  startOfWeek,
  suggestionHint,
  uniTone,
  upsertFeed,
  weekRange,
  widgetState
} from "./uni";

const NOW = new Date(2026, 11, 14, 10, 0);

const link = (overrides: Partial<UniIliasLink> = {}): UniIliasLink => ({
  assignedBy: null,
  count: 1,
  courseId: null,
  ignored: false,
  label: "Übung: Blatt 0 bis Blatt 5",
  nextDueAt: null,
  objectKey: "exc:1",
  suggestedCourseId: null,
  suggestion: null,
  ...overrides
});

const feed = (source: UniFeedStatus["source"]): UniFeedStatus => ({
  failingSince: null,
  host: "host",
  lastError: null,
  lastEventCount: 1,
  lastSuccessAt: null,
  source,
  urlHint: "…a3f9"
});

describe("countdownLabel", () => {
  it("counts days from two days on and says morgen for tomorrow", () => {
    expect(countdownLabel(new Date(2026, 11, 20, 23, 59), NOW)).toBe("6 Tage");
    expect(countdownLabel(new Date(2026, 11, 15, 8, 0), NOW)).toBe("morgen");
  });

  it("counts hours and minutes on the day itself", () => {
    expect(countdownLabel(new Date(2026, 11, 14, 19, 0), NOW)).toBe("noch 9 Std.");
    expect(countdownLabel(new Date(2026, 11, 14, 11, 50), NOW)).toBe("in 1 Std. 50 Min.");
    expect(countdownLabel(new Date(2026, 11, 14, 12, 0), NOW)).toBe("in 2 Std.");
    expect(countdownLabel(new Date(2026, 11, 14, 10, 20), NOW)).toBe("in 20 Min.");
  });

  it("reads a moment that has passed as vorbei", () => {
    expect(countdownLabel(new Date(2026, 11, 14, 9, 0), NOW)).toBe("vorbei");
  });
});

describe("weeks", () => {
  it("starts the week on Monday, also for a Sunday", () => {
    expect(startOfWeek(new Date(2026, 11, 14, 15, 0))).toEqual(new Date(2026, 11, 14));
    expect(startOfWeek(new Date(2026, 11, 20, 23, 59))).toEqual(new Date(2026, 11, 14));
  });

  it("asks for Monday to the next Monday", () => {
    const { from, to } = weekRange(new Date(2026, 11, 14));
    expect(new Date(to).getTime() - new Date(from).getTime()).toBeGreaterThanOrEqual(7 * 24 * 3_600_000 - 3_600_000);
    expect(new Date(to).getDay()).toBe(1);
  });

  it("puts every entry on its day, Monday to Sunday", () => {
    const week = groupByDay(
      [{ startAt: new Date(2026, 11, 14, 9).toISOString() }, { startAt: new Date(2026, 11, 20, 23, 59).toISOString() }, { startAt: new Date(2026, 11, 21, 9).toISOString() }],
      new Date(2026, 11, 14)
    );

    expect(week).toHaveLength(7);
    expect(week[0]).toMatchObject({ key: "2026-12-14" });
    expect(week[0].items).toHaveLength(1);
    expect(week[6].items).toHaveLength(1);
    expect(week.flatMap((day) => day.items)).toHaveLength(2);
  });
});

describe("feeds and tones", () => {
  it("replaces a feed of the same source and keeps C@MPUS first", () => {
    expect(upsertFeed([feed("ILIAS")], feed("CAMPUS")).map((entry) => entry.source)).toEqual(["CAMPUS", "ILIAS"]);
    expect(upsertFeed([feed("CAMPUS"), feed("ILIAS")], { ...feed("CAMPUS"), urlHint: "…zzzz" })[0].urlHint).toBe("…zzzz");
  });

  it("maps the course color to a tag tone", () => {
    expect(uniTone("PLUM")).toBe("plum");
    expect(uniTone("STONE")).toBe("stone");
  });
});

describe("ILIAS objects", () => {
  it("builds the ILIAS page of an object", () => {
    expect(iliasUrl("exc:4663205")).toBe("https://ilias3.uni-stuttgart.de/go/exc/4663205");
  });

  it("sorts objects into sections", () => {
    expect(sectionOf(link())).toBe("open");
    expect(sectionOf(link({ courseId: "c", assignedBy: "AUTO" }))).toBe("auto");
    expect(sectionOf(link({ courseId: "c", assignedBy: "USER" }))).toBe("byUser");
    expect(sectionOf(link({ ignored: true }))).toBe("ignored");
  });

  it("folds sessions of one course into one row and leaves other objects alone", () => {
    const sessions = Array.from({ length: 3 }, (_, index) =>
      link({ courseId: "linux", assignedBy: "AUTO", label: index === 0 ? "Übung 02" : `Thema ${index}`, nextDueAt: `2026-12-${20 - index}T17:30:00.000Z`, objectKey: `sess:${index}`, suggestedCourseId: "linux", suggestion: "SURE" })
    );
    const groups = groupLinks([...sessions, link({ objectKey: "exc:1" }), link({ objectKey: "exc:2" })]);

    expect(groups.auto).toHaveLength(1);
    expect(groups.auto[0]).toMatchObject({ count: 3, label: '3 Sitzungen, zum Beispiel "Übung 02"', nextDueAt: "2026-12-18T17:30:00.000Z" });
    expect(groups.auto[0].objectKeys).toEqual(["sess:0", "sess:1", "sess:2"]);
    expect(groups.open.map((group) => group.key)).toEqual(["exc:1", "exc:2"]);
  });

  it("does not fold sessions of different courses", () => {
    const groups = groupLinks([link({ objectKey: "sess:1", suggestedCourseId: "a", suggestion: "GUESS" }), link({ objectKey: "sess:2", suggestedCourseId: "b", suggestion: "GUESS" })]);

    expect(groups.open).toHaveLength(2);
  });

  it("summarizes count and next date, and names the hint", () => {
    expect(linkSummary({ count: 1, nextDueAt: null })).toBe("1 Eintrag");
    expect(linkSummary({ count: 6, nextDueAt: new Date(2026, 11, 20).toISOString() })).toMatch(/^6 Einträge, nächster So, 20\. Dez/);
    expect(suggestionHint("GUESS")).toBe("Geraten, bitte bestätigen");
    expect(suggestionHint(null)).toContain("In ILIAS öffnen");
  });
});

describe("widgetState", () => {
  const event = (day: number, kind: "EXAM" | "LECTURE" = "LECTURE") => ({ kind, startAt: new Date(2026, 11, day, 10).toISOString() }) as never;
  const none = { deadlines: [], nextEvent: null, nextExam: null, todayEvents: [] };

  it("shows a deadline due today first", () => {
    const deadlines = [{ dueAt: new Date(2026, 11, 14, 23, 59).toISOString() }] as never;
    expect(widgetState({ ...none, deadlines, todayEvents: [event(14)] }, NOW)).toBe("deadline");
  });

  it("shows a lecture day, ignoring an exam today", () => {
    expect(widgetState({ ...none, todayEvents: [event(14)] }, NOW)).toBe("lecture");
    expect(widgetState({ ...none, todayEvents: [event(14, "EXAM")] }, NOW)).toBe("quiet");
  });

  it("is in the exam phase without lectures in 7 days and an exam within 30", () => {
    const exam = { ...none, nextExam: event(31, "EXAM") };

    expect(widgetState(exam, NOW)).toBe("exam");
    expect(widgetState({ ...exam, nextEvent: event(18) }, NOW)).toBe("quiet");
    expect(widgetState({ ...exam, nextEvent: event(28) }, NOW)).toBe("exam");
    expect(widgetState({ ...none, nextExam: { startAt: new Date(2027, 2, 3).toISOString() } as never }, NOW)).toBe("quiet");
  });
});
