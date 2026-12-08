import { persistQueryClientRestore } from "@tanstack/react-query-persist-client";
import { queryClient } from "../offline/queryClient";
import { ensureCacheRestored, loadFresh, readNewest } from "./cache";

jest.mock("@tanstack/react-query-persist-client", () => ({ persistQueryClientRestore: jest.fn(), persistQueryClientSave: jest.fn().mockResolvedValue(undefined) }));
jest.mock("../offline/queryPersister", () => ({ CACHE_MAX_AGE_MS: 1000, persistOptions: {} }));

const KEY = ["todos", "u1"];

beforeEach(() => {
  queryClient.clear();
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("loadFresh", () => {
  it("returns the loaded data", async () => {
    const result = await loadFresh(KEY, async () => ["a"]);
    expect(result).toMatchObject({ data: ["a"], offline: false });
  });

  it("falls back to the saved data and says offline when the request fails, without a second try", async () => {
    queryClient.setQueryData(KEY, ["saved"]);
    const fetcher = jest.fn().mockRejectedValue(new Error("Network request failed"));
    const result = await loadFresh(KEY, fetcher);
    expect(result).toMatchObject({ data: ["saved"], offline: true });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("gives up on a request that never answers, so the widget still gets drawn before the task is stopped", async () => {
    jest.useFakeTimers();
    queryClient.setQueryData(KEY, ["saved"]);
    const pending = loadFresh(KEY, () => new Promise<string[]>(() => undefined));
    await jest.advanceTimersByTimeAsync(12_000);
    await expect(pending).resolves.toMatchObject({ data: ["saved"], offline: true });
  });
});

describe("ensureCacheRestored", () => {
  it("tries again after a failed read instead of failing for the rest of the process", async () => {
    const restore = jest.mocked(persistQueryClientRestore);
    restore.mockRejectedValueOnce(new Error("broken")).mockResolvedValueOnce(undefined);
    await expect(ensureCacheRestored()).rejects.toThrow("broken");
    await expect(ensureCacheRestored()).resolves.toBeUndefined();
    expect(restore).toHaveBeenCalledTimes(2);
  });
});

describe("readNewest", () => {
  it("takes the newest data under the prefix, whichever parameters the screen used", () => {
    jest.useFakeTimers().setSystemTime(1000);
    queryClient.setQueryData(["weather", "forecast", "u1", 1, 2, 72], "wetter screen");
    jest.setSystemTime(2000);
    queryClient.setQueryData(["weather", "forecast", "u1", 1, 2, 24], "heute");
    queryClient.setQueryData(["weather", "forecast", "u1", 9, 9, 24], "other place");
    expect(readNewest(["weather", "forecast", "u1", 1, 2])).toEqual({ data: "heute", offline: false, updatedAt: 2000 });
  });

  it("skips keys that are not accepted and is empty without a match", () => {
    queryClient.setQueryData(["transit", "overview", "u2"], "someone else");
    expect(readNewest(["transit", "overview"], (key) => key.includes("u1")).data).toBeUndefined();
  });
});
