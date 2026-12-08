import { TransitActiveConnection, TransitOverview, TransitOverviewPlace } from "../../types";
import { leaveInfo } from "../../utils/leaveTime";
import { delayMinutes, departureOf, formatCountdown, formatStopName, formatTime, lineLabel, sortByDeparture } from "../../utils/transit";

export type DepartureView = {
  /** Minutes the departure is late, null without live data. */
  delay: number | null;
  /** "+2" or "pünktlich", empty without live data. */
  delayText: string;
  direction: string;
  /** "08:14", the big value: a widget cannot count down, so a clock time is never wrong. */
  clock: string;
  /** "in 6 Min" as of the last update. */
  countdown: string;
  id: string;
  line: string;
  name: string;
  /** "an 08:41, 27 Min, direkt": arrival, travel time and changes, empty without live data. */
  trip: string;
};

export type LeaveView = {
  /** "ab Gleis 2" when the platform is known. */
  detail: string;
  label: string;
};

export type TransitView = {
  departures: DepartureView[];
  /** Leave card of the next connection, null when the place has no walking time. */
  leave: LeaveView | null;
  place: string;
};

function changesText(interchanges: number) {
  if (interchanges === 0) return "direkt";
  return interchanges === 1 ? "1 Umstieg" : `${interchanges} Umstiege`;
}

function tripText(live: TransitActiveConnection["live"]) {
  if (!live) return "";
  const arrival = live.realtimeArrival ?? live.plannedArrival;
  const parts = [arrival ? `an ${formatTime(arrival)}` : null, live.durationMinutes === null ? null : `${live.durationMinutes} Min`, changesText(live.interchanges)];
  return parts.filter((part): part is string => part !== null).join(", ");
}

function departureView(connection: TransitActiveConnection): DepartureView {
  const live = connection.live;
  const departure = departureOf(connection);
  const delay = live ? live.delayMinutes ?? delayMinutes(live.plannedDeparture, live.realtimeDeparture) : null;
  return {
    clock: formatTime(departure),
    countdown: formatCountdown(departure),
    delay,
    delayText: delay === null ? "" : delay > 0 ? `+${delay}` : "pünktlich",
    direction: formatStopName(live?.direction ?? connection.destinationName),
    id: connection.id,
    line: lineLabel(live?.lineName, live?.productName),
    name: connection.name,
    trip: tripText(live)
  };
}

/** The place the widget shows: the one nearest to the last known position, else the first one. */
export function pickPlace(overview: TransitOverview): TransitOverviewPlace | null {
  return overview.places.find((place) => place.id === overview.activePlaceId) ?? overview.places[0] ?? null;
}

function leaveView(connection: TransitActiveConnection, walkMinutes: number | null, now: Date): LeaveView | null {
  const info = leaveInfo(departureOf(connection), walkMinutes, now);
  if (!info) return null;
  const live = connection.live;
  const line = lineLabel(live?.lineName, live?.productName);
  const arrival = live?.realtimeArrival ?? live?.plannedArrival;
  const platform = live?.platform ? ` ab Gleis ${live.platform}` : "";
  const detail = `${line} um ${formatTime(departureOf(connection))}${platform}${arrival ? `, an ${formatTime(arrival)}` : ""}`;
  return { detail, label: info.label };
}

/** Departures of the place, soonest first, with the leave card. Null when there is no place yet. */
export function buildTransitView(overview: TransitOverview, now: Date): TransitView | null {
  const place = pickPlace(overview);
  if (!place) return null;
  const sorted = sortByDeparture(place.connections);
  return {
    departures: sorted.map(departureView),
    leave: sorted[0] ? leaveView(sorted[0], place.walkMinutes, now) : null,
    place: place.name
  };
}
