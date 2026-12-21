import { Todo } from "../../types";
import { todoChipClasses } from "./lanes";

function todo(overrides: Partial<Todo> = {}): Todo {
  return {
    area: "UNI",
    calendarEnabled: false,
    category: null,
    completedAt: null,
    description: null,
    endAt: "2027-02-08T18:30:00.000Z",
    id: "t1",
    priorityLane: "UNI_WORK",
    reminderAt: null,
    startAt: "2027-02-08T16:30:00.000Z",
    status: "OPEN",
    title: "Prüfung: Linux",
    uniCourseId: "c1",
    ...overrides
  };
}

describe("todoChipClasses", () => {
  it("draws a Uni todo in the green of its lane", () => {
    expect(todoChipClasses(todo({ externalKey: "ilias:1" }), "RED")).toEqual({ box: "bg-tag-green", edge: "border-success", text: "text-tag-green-text" });
    expect(todoChipClasses(todo())).toEqual({ box: "bg-tag-green", edge: "border-success", text: "text-tag-green-text" });
  });

  it("draws an exam in the color of its course", () => {
    expect(todoChipClasses(todo({ externalKey: "exam:campus-1" }), "RED")).toEqual({ box: "bg-tag-red", edge: "border-tag-red-text", text: "text-tag-red-text" });
    expect(todoChipClasses(todo({ externalKey: "exam:campus-1" }), "BLUE")).toEqual({ box: "bg-tag-blue", edge: "border-tag-blue-text", text: "text-tag-blue-text" });
  });

  it("falls back to the lane while the course color is not known", () => {
    expect(todoChipClasses(todo({ externalKey: "exam:campus-1" })).box).toBe("bg-tag-green");
  });

  it("keeps device calendar entries stone", () => {
    expect(todoChipClasses(todo({ externalKey: "exam:1", source: "samsung" }), "RED").box).toBe("bg-tag-stone");
  });
});

describe("a Tischtennis match", () => {
  it("is drawn in the color of its team", () => {
    expect(todoChipClasses(todo({ color: "TEAL", source: "tischtennis" }))).toEqual({ box: "bg-tag-teal", edge: "border-tag-teal-text", text: "text-tag-teal-text" });
  });
});

describe("todoChipClasses with a picked color", () => {
  it("leaves the classes empty and hands the color on", () => {
    expect(todoChipClasses(todo({ color: "#123456", source: "tischtennis" }))).toEqual({ box: "", edge: "", hex: "#123456", text: "" });
  });
});
