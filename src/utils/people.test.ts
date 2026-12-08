import { completedByText, completionTimeText, isForMe, personInitials, personName, relativeDayLabel } from "./people";

const me = { displayName: "Kiran", id: "u1" };
const lea = { displayName: "Lea", id: "u2" };
const noon = new Date(2026, 11, 8, 12);

describe("personName", () => {
  it("says dir for the signed in user", () => {
    expect(personName(me, "u1")).toBe("dir");
    expect(personName(lea, "u1")).toBe("Lea");
  });
});

describe("personInitials", () => {
  it("uses the first letters of up to two words", () => {
    expect(personInitials(lea)).toBe("L");
    expect(personInitials({ displayName: "anna lena meier", id: "u3" })).toBe("AL");
  });
});

describe("relativeDayLabel", () => {
  it("names today, yesterday and the days of the last week", () => {
    expect(relativeDayLabel(new Date(2026, 11, 8, 7).toISOString(), noon)).toBe("heute");
    expect(relativeDayLabel(new Date(2026, 11, 7, 22).toISOString(), noon)).toBe("gestern");
    expect(relativeDayLabel(new Date(2026, 11, 5, 9).toISOString(), noon)).toBe("vor 3 Tagen");
  });
});

describe("completionTimeText", () => {
  it("names today and yesterday with the clock time", () => {
    expect(completionTimeText(new Date(2026, 11, 8, 7, 5).toISOString(), noon)).toBe("heute, 07:05");
    expect(completionTimeText(new Date(2026, 11, 7, 18, 42).toISOString(), noon)).toBe("gestern, 18:42");
  });
});

describe("completedByText", () => {
  it("reads Erledigt von Lea, gestern", () => {
    const task = { lastCompletedAt: new Date(2026, 11, 7, 18).toISOString(), lastCompletedBy: lea };
    expect(completedByText(task, "u1", noon)).toBe("Erledigt von Lea, gestern");
    expect(completedByText({ ...task, lastCompletedBy: me }, "u1", noon)).toBe("Erledigt von dir, gestern");
  });

  it("is empty until someone finished the routine", () => {
    expect(completedByText({ lastCompletedAt: null, lastCompletedBy: null }, "u1", noon)).toBeNull();
  });
});

describe("isForMe", () => {
  it("counts routines for both and for the user, not those of the other person", () => {
    expect(isForMe({ assignee: null }, "u1")).toBe(true);
    expect(isForMe({ assignee: me }, "u1")).toBe(true);
    expect(isForMe({ assignee: lea }, "u1")).toBe(false);
  });
});
