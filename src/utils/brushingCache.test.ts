import { QueryClient } from "@tanstack/react-query";
import { BrushingInput, BrushingSession } from "../types";
import { applyBrushingAnswer, brushingKey, putSessionInCache, removeSessionFromCache, sessionFromInput } from "./brushingCache";

const input = (clientId: string, time = "07:00", durationSec = 120): BrushingInput => ({ clientId, day: "2026-12-28", durationSec, source: "BRUSH", startedAt: `2026-12-28T${time}:00.000Z` });
const stored = (clientId: string, id: string, time?: string): BrushingSession => ({ ...sessionFromInput(input(clientId, time)), id });
const key = brushingKey("u1", "2026-12-01", "2026-12-31");

function setup(sessions: BrushingSession[] = []) {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  client.setQueryData(key, sessions);
  client.setQueryData(brushingKey("u1", "2027-01-01", "2027-01-31"), []);
  return client;
}
const ids = (client: QueryClient) => client.getQueryData<BrushingSession[]>(key)?.map((entry) => entry.id);

describe("brushing cache", () => {
  it("adds a brushing to the ranges that hold its day, in order", () => {
    const client = setup([stored("b", "s2", "20:00")]);

    putSessionInCache(client, "u1", stored("a", "s1"));

    expect(ids(client)).toEqual(["s1", "s2"]);
    expect(client.getQueryData(brushingKey("u1", "2027-01-01", "2027-01-31"))).toEqual([]);
  });

  it("keeps the real id when the brush reports a known session again", () => {
    const client = setup([stored("a", "s1")]);

    putSessionInCache(client, "u1", sessionFromInput(input("a", "07:00", 130)));

    expect(client.getQueryData<BrushingSession[]>(key)).toMatchObject([{ durationSec: 130, id: "s1" }]);
  });

  it("removes by id or clientId", () => {
    const client = setup([stored("a", "s1"), stored("b", "s2", "20:00")]);

    removeSessionFromCache(client, "u1", "s1");
    removeSessionFromCache(client, "u1", "b");

    expect(ids(client)).toEqual([]);
  });

  it("drops a replaced typed entry and takes over the stored one", () => {
    const client = setup([stored("manual", "m1", "07:05")]);
    putSessionInCache(client, "u1", sessionFromInput(input("a")));

    applyBrushingAnswer(client, "u1", input("a"), { replacedId: "m1", session: stored("a", "s1") });

    expect(ids(client)).toEqual(["s1"]);
  });

  it("takes a brushing out again that was deleted before", () => {
    const client = setup();
    putSessionInCache(client, "u1", sessionFromInput(input("a")));

    applyBrushingAnswer(client, "u1", input("a"), { replacedId: null, session: null });

    expect(ids(client)).toEqual([]);
  });
});
