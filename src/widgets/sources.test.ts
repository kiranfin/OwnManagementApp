import { queryClient } from "../offline/queryClient";
import { readRecentTransit } from "./sources";

jest.mock("../offline/queryPersister", () => ({ CACHE_MAX_AGE_MS: 1000, persistOptions: {} }));
jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

const MINUTE = 60 * 1000;
const START = new Date(2026, 11, 8, 8, 0).getTime();
const after = (minutes: number) => new Date(START + minutes * MINUTE);

beforeEach(() => {
  queryClient.clear();
  jest.useFakeTimers().setSystemTime(START);
});
afterEach(() => jest.useRealTimers());

describe("readRecentTransit", () => {
  it("uses departures the app loaded a few minutes ago, so the widget is not stuck on the loading card", () => {
    queryClient.setQueryData(["transit", "overview", "today", "u1", 1, 2], { places: [] });
    expect(readRecentTransit("u1", after(5)).data).toEqual({ places: [] });
  });

  it("drops departures older than ten minutes, a stale departure is worse than none", () => {
    queryClient.setQueryData(["transit", "overview", "u1", 1, 2], { places: [] });
    expect(readRecentTransit("u1", after(11)).data).toBeUndefined();
  });
});
