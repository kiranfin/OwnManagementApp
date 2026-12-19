import { pageAnchorIso } from "./calendarGrid";

describe("pageAnchorIso", () => {
  const anchor = new Date(2026, 11, 1);

  it("keeps the shown anchor", () => {
    expect(pageAnchorIso("month", anchor, 0)).toBe("2026-12-01");
  });

  it("moves a month or two weeks for the neighbours", () => {
    expect(pageAnchorIso("month", anchor, -1)).toBe("2026-11-01");
    expect(pageAnchorIso("month", anchor, 1)).toBe("2027-01-01");
    expect(pageAnchorIso("twoWeeks", new Date(2026, 11, 14), 1)).toBe("2026-12-28");
  });
});
