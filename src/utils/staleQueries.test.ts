import { isStaleQuery, QueryFacts, summarizeStaleQueries } from "./staleQueries";

const query = (patch: Partial<QueryFacts["state"]> = {}, hasObservers = true): QueryFacts => ({
  hasObservers,
  state: { data: [1], dataUpdatedAt: 1000, fetchStatus: "idle", status: "error", ...patch }
});

describe("staleQueries", () => {
  it("counts a failed refresh that still has data", () => {
    expect(isStaleQuery(query())).toBe(true);
  });

  it("ignores queries without data, healthy ones and ones nobody shows", () => {
    expect(isStaleQuery(query({ data: undefined }))).toBe(false);
    expect(isStaleQuery(query({ status: "success" }))).toBe(false);
    expect(isStaleQuery(query({}, false))).toBe(false);
  });

  it("reports the oldest data and a running retry", () => {
    const summary = summarizeStaleQueries([query({ dataUpdatedAt: 5000 }), query({ dataUpdatedAt: 2000, fetchStatus: "fetching" }), query({ status: "success" })]);

    expect(summary).toEqual({ count: 2, fetching: true, since: 2000 });
  });
});
