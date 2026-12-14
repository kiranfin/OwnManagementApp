import { describeQuickDate, parseQuickTodo } from "./parseQuickTodo";

// Wednesday, 9 December 2026, 10:00 local time.
const NOW = new Date(2026, 11, 9, 10, 0);
const day = (month: number, date: number, year = 2026) => new Date(year, month - 1, date);

describe("parseQuickTodo", () => {
  it("keeps a plain title untouched", () => {
    expect(parseQuickTodo("Steuer machen", NOW)).toEqual({ date: null, lane: null, repeat: null, time: null, title: "Steuer machen" });
  });

  it("reads relative days, weekdays and the lane tag", () => {
    expect(parseQuickTodo("Arzt morgen #side", NOW)).toMatchObject({ date: day(12, 10), lane: "SIDE", title: "Arzt" });
    expect(parseQuickTodo("Übermorgen Paket holen", NOW)).toMatchObject({ date: day(12, 11), title: "Paket holen" });
    expect(parseQuickTodo("Freitag Sport", NOW)).toMatchObject({ date: day(12, 11), title: "Sport" });
    expect(parseQuickTodo("Mittwoch Uni #uni", NOW)).toMatchObject({ date: day(12, 16), lane: "UNI_WORK" });
    expect(parseQuickTodo("am Wochenende putzen", NOW)).toMatchObject({ date: day(12, 12), title: "putzen" });
  });

  it("reads a date and moves a past date without year into next year", () => {
    expect(parseQuickTodo("Termin 24.12.", NOW)).toMatchObject({ date: day(12, 24), title: "Termin" });
    expect(parseQuickTodo("Termin 3.1.", NOW)).toMatchObject({ date: day(1, 3, 2027) });
    expect(parseQuickTodo("Termin 31.2.", NOW).date).toBeNull();
  });

  it("reads times and plans a todo with only a time for today", () => {
    expect(parseQuickTodo("Call um 9", NOW)).toMatchObject({ date: day(12, 9), time: "09:00", title: "Call" });
    expect(parseQuickTodo("morgen 14:30 Meeting", NOW)).toMatchObject({ date: day(12, 10), time: "14:30", title: "Meeting" });
    expect(parseQuickTodo("Training 18 Uhr", NOW)).toMatchObject({ time: "18:00", title: "Training" });
    expect(parseQuickTodo("Code 25:99 merken", NOW).time).toBeNull();
  });

  it("leaves unknown hashtags in the title", () => {
    expect(parseQuickTodo("Kaufen #foo", NOW)).toMatchObject({ lane: null, title: "Kaufen #foo" });
  });
});

describe("describeQuickDate", () => {
  it("names the next days and adds the time", () => {
    expect(describeQuickDate(day(12, 9), null, NOW)).toBe("Heute");
    expect(describeQuickDate(day(12, 10), "14:00", NOW)).toBe("Morgen, 14:00");
    expect(describeQuickDate(day(12, 11), null, NOW)).toBe("Übermorgen");
    expect(describeQuickDate(day(12, 18), null, NOW)).toBe("Fr, 18. Dez");
  });
});

describe("parseQuickTodo repeat rules", () => {
  // Sunday 2026-12-13
  const now = new Date(2026, 11, 13, 10, 0);

  it("reads daily, weekly, monthly and yearly words", () => {
    expect(parseQuickTodo("Tabletten täglich", now)).toMatchObject({ repeat: { type: "DAILY" }, title: "Tabletten" });
    expect(parseQuickTodo("Wäsche wöchentlich", now).repeat?.type).toBe("WEEKLY");
    expect(parseQuickTodo("Miete monatlich", now).repeat?.type).toBe("MONTHLY");
    expect(parseQuickTodo("Versicherung jährlich", now).repeat?.type).toBe("YEARLY");
    expect(parseQuickTodo("Pflanzen gießen jeden Tag", now)).toMatchObject({ repeat: { type: "DAILY" }, title: "Pflanzen gießen" });
  });

  it("reads one or several weekdays and starts on the first one", () => {
    const one = parseQuickTodo("Sport jeden Montag", now);
    expect(one.repeat).toMatchObject({ type: "WEEKLY", weekdays: [1] });
    expect(one.title).toBe("Sport");
    expect(one.date).toEqual(new Date(2026, 11, 14));

    const several = parseQuickTodo("Training jeden Donnerstag und Montag um 18 Uhr", now);
    expect(several.repeat?.weekdays).toEqual([1, 4]);
    expect(several.time).toBe("18:00");
    expect(several.date).toEqual(new Date(2026, 11, 14));
  });

  it("starts today when the weekday is today", () => {
    expect(parseQuickTodo("Pause jeden Sonntag", now).date).toEqual(new Date(2026, 11, 13));
  });

  it("keeps an explicit date as the start", () => {
    expect(parseQuickTodo("Bericht monatlich am 1.1.2027", now).date).toEqual(new Date(2027, 0, 1));
  });

  it("reads every n days and ignores impossible numbers", () => {
    expect(parseQuickTodo("Filter wechseln alle 3 Tage", now).repeat).toMatchObject({ interval: 3, type: "CUSTOM_INTERVAL" });
    expect(parseQuickTodo("Quatsch alle 0 Tage", now).repeat).toBeNull();
  });

  it("does not take a plain weekday for a repeat rule", () => {
    const parsed = parseQuickTodo("Arzt am Freitag", now);

    expect(parsed.repeat).toBeNull();
    expect(parsed.date).toEqual(new Date(2026, 11, 18));
  });
});
