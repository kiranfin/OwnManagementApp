import { Birthday } from "../../types";
import { buildBirthdayView, countdownLabel, thenLine } from "./birthdays";

const NOW = new Date(2026, 11, 7, 9, 0, 0);

function birthday(name: string, month: number, day: number, year: number | null = null): Birthday {
  return { day, id: name, month, name, note: null, year };
}

describe("countdownLabel", () => {
  it("counts days, then names the month", () => {
    expect(countdownLabel(0, NOW)).toBe("Heute");
    expect(countdownLabel(1, NOW)).toBe("Morgen");
    expect(countdownLabel(5, NOW)).toBe("in 5 Tagen");
    expect(countdownLabel(39, new Date(2027, 0, 15))).toBe("Januar");
  });
});

describe("buildBirthdayView", () => {
  const list = [birthday("Tom", 12, 12, 1995), birthday("Lea", 12, 8, 2002), birthday("Oma Rita", 12, 21, 1946), birthday("Mia", 1, 15, 2007)];

  it("headlines the next person with the age they turn", () => {
    const view = buildBirthdayView(list, NOW);
    expect(view?.headline).toBe("Lea wird 24");
    expect(view?.headlineLabel).toBe("Morgen, Di 8. Dez.");
    expect(view?.later.map((row) => row.name)).toEqual(["Tom", "Oma Rita", "Mia"]);
  });

  it("writes the date line with the age and the far countdown as a month", () => {
    const rows = buildBirthdayView(list, NOW)?.later ?? [];
    expect(rows[0].dateLine).toBe("Sa, 12. Dez., wird 31");
    expect(rows[0].label).toBe("in 5 Tagen");
    expect(rows[2].label).toBe("Januar");
  });

  it("puts everyone of the same day in the headline", () => {
    const view = buildBirthdayView([birthday("Lea", 12, 8), birthday("Jan", 12, 8)], NOW);
    expect(view?.headline).toBe("Jan, Lea");
    expect(view?.next).toHaveLength(2);
  });

  it("calls it Heute on the day and leaves the age out without a year", () => {
    const view = buildBirthdayView([birthday("Jonas", 12, 7)], NOW);
    expect(view?.headlineLabel).toBe("Heute");
    expect(view?.headline).toBe("Jonas");
  });

  it("is null without birthdays", () => {
    expect(buildBirthdayView([], NOW)).toBeNull();
  });
});

describe("thenLine", () => {
  it("names who comes after and when", () => {
    const list = [birthday("Lea", 12, 7), birthday("Tom", 12, 11), birthday("Mia", 1, 15)];
    expect(thenLine(buildBirthdayView(list, NOW)!)).toBe("Dann Tom in 4 Tagen");
    expect(thenLine(buildBirthdayView([list[0], list[2]], NOW)!)).toBe("Dann Mia im Januar");
  });

  it("is empty for a single birthday", () => {
    expect(thenLine(buildBirthdayView([birthday("Lea", 12, 7)], NOW)!)).toBe("");
  });
});
