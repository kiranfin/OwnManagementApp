import { monthName, monthSentence, spentShare } from "./financeMonth";

const month = { daysLeft: 12, incomeCents: 142000, month: "2026-12", netCents: 43365, spentCents: -98635 };

describe("month", () => {
  it("names the month", () => {
    expect(monthName("2026-12")).toBe("Dezember");
    expect(monthName("2026-03")).toBe("März");
  });

  it("works out the share that is spent", () => {
    expect(spentShare(month)).toBe(69);
    expect(spentShare({ ...month, spentCents: -300000 })).toBe(100);
    expect(spentShare({ ...month, incomeCents: 0 })).toBeNull();
  });

  it("writes the sentence", () => {
    expect(monthSentence(month)).toBe("69 % der Eingänge schon ausgegeben, 12 Tage übrig");
    expect(monthSentence({ ...month, daysLeft: 1, incomeCents: 0 })).toBe("Noch keine Eingänge, 1 Tag übrig");
  });
});
