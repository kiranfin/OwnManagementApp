import { moveModule, normalizeHiddenModules, normalizeModuleOrder, toggleHiddenModule } from "./moduleLayout";

const defaults = ["todos", "household", "shopping", "notes"];

describe("normalizeModuleOrder", () => {
  it("keeps the saved order, drops unknown ids and duplicates and appends new modules", () => {
    expect(normalizeModuleOrder(["notes", "gone", "todos", "notes"], defaults)).toEqual(["notes", "todos", "household", "shopping"]);
  });

  it("falls back to the default order for anything that is not a list", () => {
    expect(normalizeModuleOrder(undefined, defaults)).toEqual(defaults);
  });
});

describe("normalizeHiddenModules", () => {
  it("keeps only known ids once", () => {
    expect(normalizeHiddenModules(["notes", "gone", "notes", 3], defaults)).toEqual(["notes"]);
  });

  it("hides nothing when the stored value is not a list", () => {
    expect(normalizeHiddenModules("notes", defaults)).toEqual([]);
  });
});

describe("moveModule", () => {
  it("swaps with the neighbour", () => {
    expect(moveModule(defaults, "shopping", -1)).toEqual(["todos", "shopping", "household", "notes"]);
  });

  it("skips modules that are not visible", () => {
    const visible = ["todos", "shopping", "notes"];
    expect(moveModule(defaults, "todos", 1, visible)).toEqual(["shopping", "household", "todos", "notes"]);
  });

  it("does nothing at the edge", () => {
    expect(moveModule(defaults, "todos", -1)).toEqual(defaults);
  });
});

describe("toggleHiddenModule", () => {
  it("hides a visible module and shows a hidden one again", () => {
    expect(toggleHiddenModule([], "notes")).toEqual(["notes"]);
    expect(toggleHiddenModule(["notes", "todos"], "notes")).toEqual(["todos"]);
  });
});
