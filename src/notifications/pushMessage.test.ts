import { pushLinkPath, pushQueryRoots } from "./pushMessage";

describe("pushMessage", () => {
  it("opens Einkauf and Haushalt for the matching module", () => {
    expect(pushLinkPath({ id: "l1", module: "shopping" })).toBe("einkauf");
    expect(pushLinkPath({ module: "household" })).toBe("haushalt");
    expect(pushLinkPath({ module: "uni" })).toBe("uni");
    expect(pushLinkPath({ module: "finance" })).toBe("finanzen/verbindungen");
  });

  it("ignores messages of other modules and odd data", () => {
    expect(pushLinkPath({ module: "todos" })).toBeNull();
    expect(pushLinkPath(null)).toBeNull();
    expect(pushLinkPath("household")).toBeNull();
    expect(pushQueryRoots({ module: "todos" })).toEqual([]);
  });

  it("refetches what the module shows", () => {
    expect(pushQueryRoots({ module: "shopping" })).toEqual(["shopping-lists", "dashboard"]);
    expect(pushQueryRoots({ module: "household" })).toEqual(["household", "dashboard"]);
    expect(pushQueryRoots({ module: "uni" })).toEqual(["uni", "todos", "dashboard"]);
    expect(pushQueryRoots({ module: "finance" })).toEqual(["finance"]);
  });
});
