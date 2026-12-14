import { shouldPersistQuery } from "./persistedQueries";

const success = { status: "success" };

describe("shouldPersistQuery", () => {
  it("keeps successful queries of the allow list", () => {
    expect(shouldPersistQuery({ queryKey: ["todos", "u1"], state: success })).toBe(true);
    expect(shouldPersistQuery({ queryKey: ["shopping-lists", "u1"], state: success })).toBe(true);
    expect(shouldPersistQuery({ queryKey: ["dashboard", "today", "u1"], state: success })).toBe(true);
    expect(shouldPersistQuery({ queryKey: ["households", "me", "u1"], state: success })).toBe(true);
    expect(shouldPersistQuery({ queryKey: ["nutrition", "u1", "day", "2026-12-09"], state: success })).toBe(true);
    expect(shouldPersistQuery({ queryKey: ["uni", "today", "u1"], state: success })).toBe(true);
  });

  it("keeps the CoC player and the club schedule but not the running war or club search", () => {
    expect(shouldPersistQuery({ queryKey: ["coc", "player", "2PP"], state: success })).toBe(true);
    expect(shouldPersistQuery({ queryKey: ["tischtennis", "schedule", "TTBW", "2055064", "26--27"], state: success })).toBe(true);
    expect(shouldPersistQuery({ queryKey: ["coc", "war", "2CC0"], state: success })).toBe(false);
    expect(shouldPersistQuery({ queryKey: ["tischtennis", "search", "pleid"], state: success })).toBe(false);
  });

  it("drops transit and server data", () => {
    expect(shouldPersistQuery({ queryKey: ["transit", "overview", "u1"], state: success })).toBe(false);
    expect(shouldPersistQuery({ queryKey: ["server", "overview"], state: success })).toBe(false);
  });

  it("drops queries that are loading or failed", () => {
    expect(shouldPersistQuery({ queryKey: ["todos", "u1"], state: { status: "pending" } })).toBe(false);
    expect(shouldPersistQuery({ queryKey: ["todos", "u1"], state: { status: "error" } })).toBe(false);
  });
});
