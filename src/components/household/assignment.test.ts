import { assigneeLabel, assignmentFields, assignmentOf, rotationHint } from "./assignment";

const me = { displayName: "Kiran", id: "u1" };
const lea = { displayName: "Lea", id: "u2" };

describe("assignmentOf", () => {
  it("reads both, a person and abwechselnd from a routine", () => {
    expect(assignmentOf({ assignee: null, rotate: false })).toBe("both");
    expect(assignmentOf({ assignee: lea, rotate: false })).toBe("u2");
    expect(assignmentOf({ assignee: lea, rotate: true })).toBe("rotate");
  });
});

describe("assignmentFields", () => {
  it("maps every choice to the backend fields", () => {
    expect(assignmentFields("both", "u1")).toEqual({ assigneeId: null, rotate: false });
    expect(assignmentFields("u2", "u1")).toEqual({ assigneeId: "u2", rotate: false });
    expect(assignmentFields("rotate", "u1")).toEqual({ assigneeId: "u1", rotate: true });
  });
});

describe("assigneeLabel", () => {
  it("says Nur du for a private routine", () => {
    expect(assigneeLabel({ assignee: null, rotate: false, shared: false }, "u1")).toMatchObject({ kind: "private", text: "Nur du" });
  });

  it("names both, the other person and the user", () => {
    expect(assigneeLabel({ assignee: null, rotate: false, shared: true }, "u1").text).toBe("Ihr beide");
    expect(assigneeLabel({ assignee: lea, rotate: false, shared: true }, "u1").text).toBe("Lea");
    expect(assigneeLabel({ assignee: me, rotate: false, shared: true }, "u1").text).toBe("Du");
  });

  it("shows whose turn it is for abwechselnd", () => {
    expect(assigneeLabel({ assignee: me, rotate: true, shared: true }, "u1").text).toBe("Abwechselnd, jetzt du");
    expect(assigneeLabel({ assignee: lea, rotate: true, shared: true }, "u1").text).toBe("Abwechselnd, jetzt Lea");
    expect(assigneeLabel({ assignee: null, rotate: true, shared: true }, "u1").text).toBe("Abwechselnd");
  });
});

describe("rotationHint", () => {
  it("tells who is next", () => {
    expect(rotationHint(lea, "u1")).toBe("Nach dem Erledigen ist die andere Person dran. Jetzt ist Lea dran.");
    expect(rotationHint(me, "u1")).toBe("Nach dem Erledigen ist die andere Person dran. Jetzt bist du dran.");
    expect(rotationHint(null, "u1")).toBe("Nach dem Erledigen ist die andere Person dran.");
  });
});
