import { at, lecture, slot, subject } from "../test/lectureFixtures";
import { continueLabel, durationLabel, entryMeta, entryTitle, syncedLabel, undatedLabel, weekRangeLabel, weekSpokenLabel, weekTitle } from "./lectureLabels";
import { continueEntry, datedEntries, firstOpenWeek, isoWeek, lecturePath, lectureTotals, lectureWeeks, minutesLeft, placedLectures, slotState, undatedSubjects } from "./lectures";

// Tuesday of calendar week 52.
const NOW = at(2026, 12, 22, 12);

const entriesOf = (...slots: ReturnType<typeof slot>[]) => datedEntries([subject({ slots })], NOW);
const summary = (entries: ReturnType<typeof entriesOf>, now = NOW) => lectureTotals(entries, now);

describe("slot state", () => {
  it("is upcoming until the date is over", () => {
    const today = slot(at(2026, 12, 22, 11), lecture(1));

    expect(slotState(today, at(2026, 12, 22, 12))).toBe("upcoming");
    expect(slotState(today, at(2026, 12, 22, 12, 30))).toBe("open");
  });

  it("waits for the end of the day when only the day is known", () => {
    const day = { ...slot(at(2026, 12, 22, 0), lecture(1)), endAt: null };

    expect(slotState(day, at(2026, 12, 22, 23, 59))).toBe("upcoming");
    expect(slotState(day, at(2026, 12, 23, 0))).toBe("open");
  });

  it("counts a date without a lecture or without a summary as missing", () => {
    expect(slotState(slot(at(2026, 12, 1), null), NOW)).toBe("missing");
    expect(slotState(slot(at(2026, 12, 1), lecture(1, { readingMinutes: null })), NOW)).toBe("missing");
  });

  it("keeps a lecture read ahead as read", () => {
    expect(slotState(slot(at(2027, 1, 12), lecture(1, { readAt: NOW.toISOString() })), NOW)).toBe("read");
  });
});

describe("totals", () => {
  it("splits this week from the weeks before, from Sunday to Monday", () => {
    const entries = entriesOf(slot(at(2026, 12, 20, 23), lecture(1)), slot(at(2026, 12, 21, 0), lecture(2)));

    expect(summary(entries)).toMatchObject({ earlier: 1, open: 2, thisWeek: 1 });
  });

  it("adds no minutes for missing ones and takes the position into account", () => {
    const entries = entriesOf(slot(at(2026, 12, 1), lecture(1, { position: 0.4, readingMinutes: 10 })), slot(at(2026, 12, 8), null));

    expect(summary(entries)).toMatchObject({ minutes: 6, open: 2 });
  });

  it("is empty when everything is read", () => {
    const entries = entriesOf(slot(at(2026, 12, 1), lecture(1, { readAt: NOW.toISOString() })), slot(at(2027, 1, 12), lecture(2)));

    expect(summary(entries)).toEqual({ earlier: 0, minutes: 0, open: 0, thisWeek: 0 });
  });

  it("counts open ones even when all of them are missing", () => {
    expect(summary(entriesOf(slot(at(2026, 12, 1), null), slot(at(2026, 12, 8), null)))).toMatchObject({ minutes: 0, open: 2 });
  });

  it("rounds the minutes up and keeps at least one", () => {
    expect(minutesLeft(lecture(1, { position: 0.99, readingMinutes: 10 }))).toBe(1);
    expect(minutesLeft(lecture(1, { position: 0.5, readingMinutes: 9 }))).toBe(5);
    expect(minutesLeft(lecture(1, { readingMinutes: null }))).toBe(0);
  });
});

describe("weeks", () => {
  it("stops at this week, unless a later one is read already", () => {
    const plain = lectureWeeks(entriesOf(slot(at(2026, 12, 15), lecture(1)), slot(at(2027, 1, 12), lecture(2))), NOW);
    const readAhead = lectureWeeks(entriesOf(slot(at(2027, 1, 12), lecture(2, { readAt: NOW.toISOString() }))), NOW);

    expect(plain.map((week) => isoWeek(week.start))).toEqual([51]);
    expect(readAhead.map((week) => isoWeek(week.start))).toEqual([2]);
  });

  it("runs across the change of the year", () => {
    const later = at(2027, 1, 6);
    const entries = datedEntries([subject({ slots: [slot(at(2026, 12, 29), lecture(1)), slot(at(2027, 1, 5), lecture(2))] })], later);
    const weeks = lectureWeeks(entries, later);

    expect(weeks.map((week) => isoWeek(week.start))).toEqual([53, 1]);
    expect(weeks.map(weekTitle)).toEqual(["KW 53", "Diese Woche"]);
  });

  it("keeps Monday to Sunday together across the change to summer time", () => {
    const after = at(2027, 3, 29, 9);
    const entries = datedEntries([subject({ slots: [slot(at(2027, 3, 22, 0, 30), lecture(1)), slot(at(2027, 3, 28, 23), lecture(2))] })], after);
    const weeks = lectureWeeks(entries, after);

    expect(weeks).toHaveLength(1);
    expect(weekRangeLabel(weeks[0])).toBe("22.3. bis 28.3.");
    expect(isoWeek(weeks[0].start)).toBe(12);
  });

  it("opens this week, else the newest one with something to read", () => {
    const current = lectureWeeks(entriesOf(slot(at(2026, 12, 15), lecture(1)), slot(at(2026, 12, 24), lecture(2))), NOW);
    const before = lectureWeeks(entriesOf(slot(at(2026, 12, 8), lecture(1)), slot(at(2026, 12, 15), lecture(2, { readAt: NOW.toISOString() }))), NOW);

    expect(firstOpenWeek(current)).toBe(current[1].start.getTime());
    expect(firstOpenWeek(before)).toBe(before[0].start.getTime());
    expect(firstOpenWeek([])).toBeNull();
  });

  it("names a week for the screen reader", () => {
    const [week] = lectureWeeks(entriesOf(slot(at(2026, 12, 14), lecture(1)), slot(at(2026, 12, 15), lecture(2, { readAt: NOW.toISOString() }))), NOW);

    expect(weekSpokenLabel(week)).toBe("Kalenderwoche 51, 1 von 2 offen");
  });
});

describe("what to continue", () => {
  it("takes a started lecture before an older one", () => {
    const entries = entriesOf(slot(at(2026, 12, 1), lecture(1)), slot(at(2026, 12, 8), lecture(2, { position: 0.4, readingMinutes: 10 })));

    expect(continueLabel(continueEntry(entries)!)).toBe("ASE 2 weiterlesen, noch 6 Min");
  });

  it("takes the oldest one with a summary, never a missing one", () => {
    const entries = entriesOf(slot(at(2026, 12, 1), null), slot(at(2026, 12, 8), lecture(2)));

    expect(continueLabel(continueEntry(entries)!)).toBe("ASE 2 lesen, 12 Min");
    expect(continueEntry(entriesOf(slot(at(2026, 12, 1), null)))).toBeUndefined();
  });
});

describe("lectures with their dates", () => {
  it("lists them by number with the uid of the date, also the ones without a date", () => {
    const held = subject({ slots: [slot(at(2026, 12, 8), lecture(2)), slot(at(2026, 12, 1), lecture(1)), slot(at(2026, 12, 15), null)], undated: [lecture(3)] });
    const placed = placedLectures(held);

    expect(placed.map((entry) => entry.lecture.number)).toEqual([1, 2, 3]);
    expect(placed[0].uid).toBe(at(2026, 12, 1).toISOString());
    expect(placed[2]).toMatchObject({ startAt: null, uid: null });
  });
});

describe("wording", () => {
  it("describes a lecture and an empty date", () => {
    const [held, empty] = entriesOf(slot(at(2026, 12, 14), lecture(9, { readingMinutes: 13 })), slot(at(2026, 12, 16), null));

    expect(entryMeta(held)).toBe("Mo 14.12., Vorlesung 9, 13 Min");
    expect(entryMeta(empty)).toBe("Mi 16.12., noch nicht in Study");
    expect(entryTitle(empty)).toBe("Vorlesung vom Mittwoch");
  });

  it("lists subjects without a week with their reading count and a coming exam", () => {
    const linux = subject({ examAt: at(2027, 2, 8).toISOString(), mode: "UNDATED", undated: [lecture(1, { readAt: NOW.toISOString() }), lecture(2)] });
    const rest = subject({ examAt: at(2026, 10, 1).toISOString(), id: "s2", undated: [lecture(3)] });
    const [whole, leftover] = undatedSubjects([linux, rest, subject({ id: "s3" })]);

    expect(undatedLabel(whole, NOW)).toBe("1 von 2 gelesen, Prüfung am 8.2.");
    expect(undatedLabel(leftover, NOW)).toBe("0 von 1 ohne Termin gelesen");
  });

  it("says how long and how old", () => {
    expect(durationLabel(45)).toBe("45 Min");
    expect(durationLabel(60)).toBe("1 Std");
    expect(durationLabel(89)).toBe("1 Std 29 Min");
    expect(syncedLabel(at(2026, 12, 22, 11, 55).toISOString(), NOW)).toBe("Stand vor 5 Min");
    expect(syncedLabel(at(2026, 12, 20).toISOString(), NOW)).toBe("Stand 20.12.");
    expect(syncedLabel(null, NOW)).toBe("Noch nicht synchronisiert");
  });

  it("encodes the id in the link into Study", () => {
    expect(lecturePath("a b/c")).toBe("lecture/a%20b%2Fc?tab=read");
  });
});
