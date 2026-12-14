import { Todo } from "../../types";
import {
  clampInterval,
  isRepeating,
  NO_REPEAT,
  repeatLabel,
  repeatProblem,
  RepeatRule,
  ruleFromTodo,
  ruleToCreate,
  ruleToUpdate,
  toggleWeekday,
  weekdayOfIsoDate,
  withRepeatType
} from "./recurrence";

const rule = (overrides: Partial<RepeatRule>): RepeatRule => ({ ...NO_REPEAT, ...overrides });

describe("repeatLabel", () => {
  it("describes every rule in German", () => {
    expect(repeatLabel(NO_REPEAT)).toBe("Nie");
    expect(repeatLabel(rule({ type: "DAILY" }))).toBe("Jeden Tag");
    expect(repeatLabel(rule({ type: "WEEKLY" }))).toBe("Jede Woche");
    expect(repeatLabel(rule({ type: "WEEKLY", weekdays: [4] }))).toBe("Jeden Do");
    expect(repeatLabel(rule({ type: "WEEKLY", weekdays: [1, 4] }))).toBe("Jeden Mo und Do");
    expect(repeatLabel(rule({ type: "WEEKLY", weekdays: [1, 3, 5] }))).toBe("Jeden Mo, Mi und Fr");
    expect(repeatLabel(rule({ interval: 3, type: "CUSTOM_INTERVAL" }))).toBe("Alle 3 Tage");
  });

  it("names the day of a monthly and yearly rule from the start date", () => {
    expect(repeatLabel(rule({ type: "MONTHLY" }), "2027-01-01")).toBe("Jeden Monat am 1.");
    expect(repeatLabel(rule({ type: "YEARLY" }), "2027-05-04")).toBe("Jedes Jahr am 4. Mai");
    expect(repeatLabel(rule({ type: "MONTHLY" }))).toBe("Jeden Monat");
  });

  it("adds the end date", () => {
    expect(repeatLabel(rule({ type: "DAILY", until: "2027-03-09" }))).toBe("Jeden Tag, bis 9.3.2027");
  });
});

describe("rule helpers", () => {
  it("keeps what still applies when the type changes", () => {
    const weekly = rule({ type: "WEEKLY", until: "2027-01-01", weekdays: [1, 4] });

    expect(withRepeatType(weekly, "DAILY")).toMatchObject({ until: "2027-01-01", weekdays: [] });
    expect(withRepeatType(weekly, null)).toMatchObject({ type: null, until: "", weekdays: [] });
  });

  it("toggles weekdays sorted and keeps at least one", () => {
    const weekly = rule({ type: "WEEKLY", weekdays: [4] });

    expect(toggleWeekday(weekly, 1).weekdays).toEqual([1, 4]);
    expect(toggleWeekday(toggleWeekday(weekly, 1), 4).weekdays).toEqual([1]);
    expect(toggleWeekday(weekly, 4)).toBe(weekly);
  });

  it("finds the weekday of a day", () => {
    expect(weekdayOfIsoDate("2026-12-13")).toBe(7);
    expect(weekdayOfIsoDate("2026-12-14")).toBe(1);
    expect(weekdayOfIsoDate("")).toBeNull();
  });

  it("clamps the interval", () => {
    expect(clampInterval(0)).toBe(1);
    expect(clampInterval(2.4)).toBe(2);
    expect(clampInterval(9999)).toBe(365);
    expect(clampInterval(Number.NaN)).toBe(1);
  });

  it("asks for a start date and a sensible end", () => {
    expect(repeatProblem(NO_REPEAT, "")).toBeNull();
    expect(repeatProblem(rule({ type: "DAILY" }), "")).toMatch(/Datum/);
    expect(repeatProblem(rule({ type: "DAILY", until: "2026-01-01" }), "2026-12-01")).toMatch(/Ende/);
    expect(repeatProblem(rule({ type: "DAILY", until: "2027-01-01" }), "2026-12-01")).toBeNull();
  });
});

describe("rule and API fields", () => {
  it("sends nulls for Nie so a series stops", () => {
    expect(ruleToUpdate(NO_REPEAT)).toEqual({ recurrenceInterval: null, recurrenceType: null, recurrenceUntil: null, recurrenceWeekdays: [] });
  });

  it("sends only what the rule needs", () => {
    expect(ruleToUpdate(rule({ interval: 3, type: "CUSTOM_INTERVAL" }))).toMatchObject({ recurrenceInterval: 3, recurrenceWeekdays: [] });
    expect(ruleToUpdate(rule({ type: "WEEKLY", weekdays: [1, 4] }))).toMatchObject({ recurrenceInterval: null, recurrenceType: "WEEKLY", recurrenceWeekdays: [1, 4] });
  });

  it("ends the series at the end of the last day, in local time", () => {
    const until = ruleToUpdate(rule({ type: "DAILY", until: "2027-03-09" })).recurrenceUntil;

    expect(until).toMatch(/^2027-03-09T23:59:00[+-]\d\d:\d\d$/);
  });

  it("leaves unset fields out when creating", () => {
    expect(ruleToCreate(NO_REPEAT)).toEqual({});
    expect(ruleToCreate(rule({ type: "DAILY" }))).toEqual({ recurrenceType: "DAILY" });
    expect(ruleToCreate(rule({ type: "WEEKLY", weekdays: [2] }))).toEqual({ recurrenceType: "WEEKLY", recurrenceWeekdays: [2] });
  });

  it("reads the rule back from a stored todo", () => {
    const todo = { recurrenceInterval: null, recurrenceType: "WEEKLY", recurrenceUntil: null, recurrenceWeekdays: [4, 1] } as Pick<Todo, "recurrenceInterval" | "recurrenceType" | "recurrenceUntil" | "recurrenceWeekdays">;

    expect(ruleFromTodo(todo)).toEqual({ interval: 2, type: "WEEKLY", until: "", weekdays: [1, 4] });
    expect(ruleFromTodo({})).toBe(NO_REPEAT);
    expect(isRepeating({ recurrenceType: "DAILY" })).toBe(true);
    expect(isRepeating({})).toBe(false);
  });
});
