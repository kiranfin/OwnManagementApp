import { QueryClient } from "@tanstack/react-query";
import { SleepNight, SleepNightInput } from "../types";
import { nightFromInput, putNightInCache, removeNightFromCache, sleepKey } from "./sleepCache";

const input: SleepNightInput = { asleepMin: 420, awakenings: [], awakeMin: 0, bedAt: "2026-12-20T22:30:00.000Z", clientId: "c1", confidence: "OK", source: "PHONE", wakeAt: "2026-12-21T05:30:00.000Z" };
const night = (day: string, asleepMin = 420): SleepNight => ({ ...nightFromInput(day, input), asleepMin });

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  client.setQueryData(sleepKey("u1", "2026-12-01", "2026-12-31"), [night("2026-12-19"), night("2026-12-20")]);
  client.setQueryData(sleepKey("u1", "2027-01-01", "2027-01-31"), []);
  return client;
}

describe("sleep cache", () => {
  it("builds a night from the input", () => {
    expect(nightFromInput("2026-12-21", { ...input, ignored: true })).toMatchObject({ corrected: true, day: "2026-12-21", firstApp: null, ignored: true });
  });

  it("replaces the night of a day and keeps the list sorted", () => {
    const client = setup();

    putNightInCache(client, "u1", night("2026-12-20", 300));
    putNightInCache(client, "u1", night("2026-12-18"));

    const list = client.getQueryData<SleepNight[]>(sleepKey("u1", "2026-12-01", "2026-12-31"));
    expect(list?.map((entry) => [entry.day, entry.asleepMin])).toEqual([["2026-12-18", 420], ["2026-12-19", 420], ["2026-12-20", 300]]);
  });

  it("leaves ranges alone that do not hold the day, and other accounts", () => {
    const client = setup();
    client.setQueryData(sleepKey("u2", "2026-12-01", "2026-12-31"), []);

    putNightInCache(client, "u1", night("2026-12-21"));

    expect(client.getQueryData(sleepKey("u1", "2027-01-01", "2027-01-31"))).toEqual([]);
    expect(client.getQueryData(sleepKey("u2", "2026-12-01", "2026-12-31"))).toEqual([]);
  });

  it("removes a night", () => {
    const client = setup();

    removeNightFromCache(client, "u1", "2026-12-19");

    expect(client.getQueryData<SleepNight[]>(sleepKey("u1", "2026-12-01", "2026-12-31"))?.map((entry) => entry.day)).toEqual(["2026-12-20"]);
  });
});
