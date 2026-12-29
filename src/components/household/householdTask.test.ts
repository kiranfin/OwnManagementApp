import { HouseholdTask } from "../../types";
import { householdDueState, householdGroups, householdSheetDateLine, householdSheetHeadline, householdStatusTone, householdTileStatus } from "./householdTask";

// Tuesday, 8 December 2026, noon.
const now = new Date(2026, 11, 8, 12);

function task(nextDueAt: Date | null, lastCompletedAt: Date | null = null): HouseholdTask {
  return {
    assignee: null,
    description: null,
    householdId: null,
    icon: null,
    id: "t1",
    interval: null,
    lastCompletedAt: lastCompletedAt?.toISOString() ?? null,
    lastCompletedBy: null,
    nextDueAt: nextDueAt?.toISOString() ?? null,
    recurrenceType: "WEEKLY",
    rotate: false,
    shared: false,
    title: "Bad putzen"
  };
}

const overdue = task(new Date(2026, 11, 6, 10));
const dueToday = task(new Date(2026, 11, 8, 18));
const tomorrow = task(new Date(2026, 11, 9, 9, 30));
const doneToday = task(new Date(2026, 11, 22, 10), new Date(2026, 11, 8, 9, 10));

describe("householdStatusTone", () => {
  it("is red when overdue, orange when due today and green when upcoming", () => {
    expect(householdStatusTone(householdDueState(overdue, now).kind)).toBe("danger");
    expect(householdStatusTone(householdDueState(dueToday, now).kind)).toBe("warning");
    expect(householdStatusTone(householdDueState(tomorrow, now).kind)).toBe("success");
  });

  it("stays neutral when done today or not planned", () => {
    expect(householdStatusTone(householdDueState(doneToday, now).kind)).toBe("neutral");
    expect(householdStatusTone(householdDueState(task(null), now).kind)).toBe("neutral");
  });
});

describe("householdTileStatus", () => {
  it("puts everything into one short line", () => {
    expect(householdTileStatus(overdue, now)).toBe("2 Tage drüber");
    expect(householdTileStatus(dueToday, now)).toBe("Heute, 18:00");
    expect(householdTileStatus(tomorrow, now)).toBe("Morgen, 09:30");
    expect(householdTileStatus(doneToday, now)).toBe("Erledigt heute");
  });
});

describe("sheet lines", () => {
  it("starts the headline with a capital letter", () => {
    expect(householdSheetHeadline(householdDueState(task(new Date(2026, 11, 11, 10)), now))).toBe("In 3 Tagen");
  });

  it("names the date with its weekday", () => {
    expect(householdSheetDateLine(overdue, now)).toBe("War fällig am Sonntag, 6. Dezember");
    expect(householdSheetDateLine(tomorrow, now)).toBe("Mittwoch, 9. Dezember, 09:30");
    expect(householdSheetDateLine(doneToday, now)).toBe("Wieder fällig am Dienstag, 22. Dezember");
    expect(householdSheetDateLine(task(null), now)).toBe("Noch nicht geplant");
  });
});

describe("householdGroups", () => {
  it("sorts the routines into the sections of the wide grid and leaves empty ones out", () => {
    const groups = householdGroups([overdue, dueToday, tomorrow, doneToday], now);

    expect(groups.map((group) => [group.title, group.tasks.length])).toEqual([
      ["Fällig", 2],
      ["Demnächst", 1],
      ["Heute erledigt", 1]
    ]);
  });

  it("keeps routines without a date apart", () => {
    expect(householdGroups([task(null)], now).map((group) => group.title)).toEqual(["Ohne Termin"]);
  });
});
