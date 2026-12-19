import { QueryClient } from "@tanstack/react-query";
import { freshestCachedData } from "./cachedPlaceholder";

describe("freshestCachedData", () => {
  it("returns the newest data under the prefix and ignores other keys", () => {
    const client = new QueryClient();
    client.setQueryData(["weather", "forecast", "u1", 48, 9, 24], "old", { updatedAt: 1000 });
    client.setQueryData(["weather", "forecast", "u1", 48, 9, 48], "new", { updatedAt: 2000 });
    client.setQueryData(["weather", "forecast", "u1", 50, 9, 72], "other place", { updatedAt: 3000 });

    expect(freshestCachedData(client, ["weather", "forecast", "u1", 48, 9])).toBe("new");
  });

  it("returns nothing when no query under the prefix has data", () => {
    expect(freshestCachedData(new QueryClient(), ["transit", "overview"])).toBeUndefined();
  });
});
