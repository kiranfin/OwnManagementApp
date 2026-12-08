import { Todo } from "../types";
import { combineDateTime, dayDiff, normalizeTime, parseIsoDate, shiftTodoToTomorrow, toIsoDate, toTimeInput, upcomingWeekend } from "./todoDates";

const NOW = new Date(2026, 11, 9, 10, 0);

describe("todoDates", () => {
  it("normalizes typed times", () => {
    expect(normalizeTime("9", "x")).toBe("09:00");
    expect(normalizeTime("930", "x")).toBe("09:30");
    expect(normalizeTime("09:30", "x")).toBe("09:30");
    expect(normalizeTime("27:80", "x")).toBe("23:59");
    expect(normalizeTime("abends", "08:00")).toBe("08:00");
  });

  it("converts between Date and local ISO dates", () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(parseIsoDate("2026-01-05")).toEqual(new Date(2026, 0, 5));
    expect(parseIsoDate("kaputt")).toBeNull();
    expect(combineDateTime("2026-12-24", "18")).toEqual(new Date(2026, 11, 24, 18, 0));
    expect(toTimeInput(new Date(2026, 0, 1, 7, 5).toISOString())).toBe("07:05");
    expect(toTimeInput("kaputt")).toBe("");
  });

  it("counts days relative to today", () => {
    expect(dayDiff(new Date(2026, 11, 10, 23, 0), NOW)).toBe(1);
    expect(dayDiff(new Date(2026, 11, 8), NOW)).toBe(-1);
  });

  it("finds the coming weekend", () => {
    expect(upcomingWeekend(NOW)).toEqual(new Date(2026, 11, 12));
    expect(upcomingWeekend(new Date(2026, 11, 13, 12))).toEqual(new Date(2026, 11, 13));
  });

  it("moves a todo to tomorrow and keeps time, duration and reminder lead", () => {
    const todo = {
      endAt: new Date(2026, 11, 9, 15, 30).toISOString(),
      reminderAt: new Date(2026, 11, 9, 14, 45).toISOString(),
      startAt: new Date(2026, 11, 9, 15, 0).toISOString()
    } as Todo;

    const shifted = shiftTodoToTomorrow(todo, NOW);

    expect(new Date(shifted.startAt)).toEqual(new Date(2026, 11, 10, 15, 0));
    expect(new Date(shifted.endAt ?? "")).toEqual(new Date(2026, 11, 10, 15, 30));
    expect(new Date(shifted.reminderAt ?? "")).toEqual(new Date(2026, 11, 10, 14, 45));
  });

  it("plans an untimed todo for 9 o'clock tomorrow", () => {
    const shifted = shiftTodoToTomorrow({ endAt: null, reminderAt: null, startAt: null } as unknown as Todo, NOW);

    expect(new Date(shifted.startAt)).toEqual(new Date(2026, 11, 10, 9, 0));
    expect(shifted.endAt).toBeNull();
  });
});
