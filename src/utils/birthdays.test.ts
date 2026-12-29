import { Birthday } from "../types";
import { birthdaysByMonth, birthdaysSoon } from "./birthdays";

function birthday(overrides: Partial<Birthday>): Birthday {
  return { day: 1, id: "1", month: 1, name: "Lena", note: null, year: 1999, ...overrides };
}

describe("birthdaysSoon", () => {
  const now = new Date(2026, 11, 7, 9, 30);

  it("splits today and tomorrow and leaves out later birthdays", () => {
    const list = [
      birthday({ day: 7, id: "a", month: 12, name: "Lena" }),
      birthday({ day: 8, id: "b", month: 12, name: "Jonas" }),
      birthday({ day: 9, id: "c", month: 12, name: "Mia" })
    ];
    const soon = birthdaysSoon(list, now);
    expect(soon.today.map((item) => item.name)).toEqual(["Lena"]);
    expect(soon.tomorrow.map((item) => item.name)).toEqual(["Jonas"]);
  });

  it("finds tomorrow across the year end", () => {
    const soon = birthdaysSoon([birthday({ day: 1, month: 1 })], new Date(2026, 11, 31, 20));
    expect(soon.tomorrow).toHaveLength(1);
  });

  it("is empty when nobody has a birthday soon", () => {
    const soon = birthdaysSoon([birthday({ day: 20, month: 6 })], now);
    expect(soon.today).toEqual([]);
    expect(soon.tomorrow).toEqual([]);
  });
});

describe("birthdaysByMonth", () => {
  it("returns all twelve months with their people in the order of the days", () => {
    const person = (name: string, month: number, day: number) => ({ day, id: name, month, name, year: null }) as Birthday;
    const months = birthdaysByMonth([person("Zoe", 2, 3), person("Ben", 2, 3), person("Ada", 2, 21)]);

    expect(months).toHaveLength(12);
    expect(months[1].people.map((entry) => entry.name)).toEqual(["Ben", "Zoe", "Ada"]);
    expect(months[0].people).toEqual([]);
  });
});
