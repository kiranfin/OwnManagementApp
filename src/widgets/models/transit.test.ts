import { TransitActiveConnection, TransitOverview } from "../../types";
import { buildTransitView, pickPlace } from "./transit";

const NOW = new Date(2026, 11, 7, 8, 2);

// The countdown wording of the app reads the system clock.
beforeAll(() => {
  jest.useFakeTimers().setSystemTime(NOW);
});
afterAll(() => jest.useRealTimers());
const at = (hour: number, minute: number) => new Date(2026, 11, 7, hour, minute).toISOString();

function connection(id: string, departure: string | null, patch: Partial<TransitActiveConnection> = {}): TransitActiveConnection {
  return {
    destinationId: "d",
    destinationName: "Stuttgart, Universität",
    error: null,
    icon: null,
    id,
    live: departure
      ? {
          delayMinutes: 2,
          direction: "Stuttgart, Dürrlewang",
          durationMinutes: 27,
          interchanges: 0,
          legs: [],
          lineName: "U12",
          lineNumber: null,
          plannedArrival: at(8, 39),
          plannedDeparture: departure,
          platform: "2",
          productClass: null,
          productName: "U-Bahn",
          realtimeArrival: at(8, 41),
          realtimeDeparture: departure,
        }
      : null,
    name: id,
    originId: "o",
    originName: "Stuttgart, Zuhause",
    sortOrder: 0,
    transitPlaceId: "p",
    ...patch
  };
}

function overview(connections: TransitActiveConnection[], walkMinutes: number | null, activePlaceId: string | null = "p"): TransitOverview {
  return {
    activePlaceId,
    generatedAt: at(8, 2),
    places: [{ connections, distanceKm: null, icon: null, id: "p", latitude: 0, longitude: 0, name: "Zuhause", radiusKm: 1, walkMinutes }],
    provider: "vvs"
  };
}

describe("buildTransitView", () => {
  it("sorts departures and shows the clock time as the big value", () => {
    const view = buildTransitView(overview([connection("later", at(8, 30)), connection("first", at(8, 14))], null), NOW);
    expect(view?.departures.map((entry) => entry.id)).toEqual(["first", "later"]);
    expect(view?.departures[0].clock).toBe("08:14");
    expect(view?.departures[0].countdown).toBe("in 12 Min");
  });

  it("writes the delay short and pünktlich on time", () => {
    const view = buildTransitView(overview([connection("late", at(8, 14))], null), NOW);
    expect(view?.departures[0].delayText).toBe("+2");

    const onTime = connection("ok", at(8, 20));
    if (onTime.live) onTime.live.delayMinutes = 0;
    expect(buildTransitView(overview([onTime], null), NOW)?.departures[0].delayText).toBe("pünktlich");
  });

  it("has no delay text without live data", () => {
    const view = buildTransitView(overview([connection("none", null)], null), NOW);
    expect(view?.departures[0].delayText).toBe("");
    expect(view?.departures[0].clock).toBe("--:--");
  });

  it("sums up the trip with arrival, travel time and changes", () => {
    const direct = buildTransitView(overview([connection("direct", at(8, 14))], null), NOW);
    expect(direct?.departures[0].trip).toBe("an 08:41, 27 Min, direkt");

    const change = connection("change", at(8, 14));
    if (change.live) Object.assign(change.live, { durationMinutes: null, interchanges: 2 });
    expect(buildTransitView(overview([change], null), NOW)?.departures[0].trip).toBe("an 08:41, 2 Umstiege");
    expect(buildTransitView(overview([connection("none", null)], null), NOW)?.departures[0].trip).toBe("");
  });

  it("builds the leave card from the walking time of the place", () => {
    const view = buildTransitView(overview([connection("first", at(8, 14))], 5), NOW);
    expect(view?.leave).toEqual({ detail: "U12 um 08:14 ab Gleis 2, an 08:41", label: "Los in 7 Min" });
  });

  it("says when the train is gone and has no leave card without a walking time", () => {
    expect(buildTransitView(overview([connection("gone", at(8, 0))], 5), NOW)?.leave?.label).toBe("Bahn verpasst");
    expect(buildTransitView(overview([connection("first", at(8, 14))], null), NOW)?.leave).toBeNull();
  });

  it("is null without a place", () => {
    expect(buildTransitView({ activePlaceId: null, generatedAt: at(8, 2), places: [], provider: "vvs" }, NOW)).toBeNull();
  });
});

describe("pickPlace", () => {
  it("takes the first place when the backend picked none", () => {
    expect(pickPlace(overview([], null, null))?.id).toBe("p");
  });
});
