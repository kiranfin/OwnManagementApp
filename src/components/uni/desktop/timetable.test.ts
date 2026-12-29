import { hourRange, placeDay } from "./timetable";

const at = (from: string, to: string) => ({ endAt: `2027-01-11T${to}:00`, startAt: `2027-01-11T${from}:00` });

describe("hourRange", () => {
  it("keeps 8 to 18 for a normal day", () => {
    expect(hourRange([at("09:45", "11:15")])).toEqual({ first: 8, last: 18 });
  });

  it("widens for early and late dates", () => {
    expect(hourRange([at("07:30", "09:00"), at("17:30", "19:15")])).toEqual({ first: 7, last: 20 });
  });
});

describe("placeDay", () => {
  it("gives dates after each other the full width", () => {
    const placed = placeDay([at("11:30", "13:00"), at("09:45", "11:30")]);
    expect(placed.map(({ lane, lanes }) => [lane, lanes])).toEqual([[0, 1], [0, 1]]);
    expect(placed[0].entry.startAt).toContain("09:45");
  });

  it("puts overlapping dates beside each other", () => {
    const placed = placeDay([at("09:00", "11:00"), at("10:00", "12:00"), at("11:00", "12:00"), at("14:00", "15:00")]);
    expect(placed.map(({ lane, lanes }) => [lane, lanes])).toEqual([[0, 2], [1, 2], [0, 2], [0, 1]]);
  });
});
