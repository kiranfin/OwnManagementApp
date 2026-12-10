import { removeById, replaceById } from "./listCache";

const entry = (id: string, title = id) => ({ id, title });

describe("replaceById", () => {
  it("swaps a temporary entry for the saved one in place", () => {
    expect(replaceById([entry("a"), entry("temp-1"), entry("b")], "temp-1", entry("c"))).toEqual([entry("a"), entry("c"), entry("b")]);
  });

  it("updates an entry with the same id", () => {
    expect(replaceById([entry("a"), entry("b")], "b", entry("b", "neu"))).toEqual([entry("a"), entry("b", "neu")]);
  });

  it("appends the saved entry when the replaced one is gone", () => {
    expect(replaceById([entry("a")], "temp-1", entry("c"))).toEqual([entry("a"), entry("c")]);
  });

  it("never shows the saved entry twice when a refetch already brought it", () => {
    expect(replaceById([entry("c"), entry("temp-1")], "temp-1", entry("c"))).toEqual([entry("c")]);
    expect(replaceById([entry("c")], "temp-1", entry("c", "neu"))).toEqual([entry("c", "neu")]);
  });
});

describe("removeById", () => {
  it("drops only the entry with that id", () => {
    expect(removeById([entry("a"), entry("b")], "a")).toEqual([entry("b")]);
  });
});
