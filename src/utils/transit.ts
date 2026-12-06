import { TransitActiveConnection } from "../types";

export const sBahnLineColors: Record<string, string> = {
  S1: "#009A44",
  S2: "#E30613",
  S3: "#F39200",
  S4: "#005CA9",
  S5: "#00A3E0",
  S6: "#8B5A2B",
  S60: "#8B5A2B"
};

/** Fallback badge colors per product when a line has no color of its own. Transit identity colors, like the S-Bahn lines. */
export const transportKindColors = {
  BUS: "#DC2626",
  SBAHN: "#16A34A",
  UBAHN: "#2563EB"
} as const;

export function normalizeTransitLine(lineName?: string | null) {
  return lineName?.replace(/^S-Bahn\s+/i, "").trim().toUpperCase() ?? "";
}

export function getTransitLineColor(productName: string | null | undefined, lineName: string | null | undefined, fallback: string) {
  const line = normalizeTransitLine(lineName);
  const product = productName?.toLowerCase() ?? "";

  if (sBahnLineColors[line]) {
    return sBahnLineColors[line];
  }

  if (product.includes("s-bahn") || line.startsWith("S")) {
    return "#16A34A";
  }

  if (product.includes("u-bahn") || line.startsWith("U")) {
    return "#2563EB";
  }

  if (product.includes("bus") || /^\d/.test(line)) {
    return "#DC2626";
  }

  return fallback;
}

/** Whole minutes until an ISO timestamp, never negative. Null when there is no valid time. */
export function minutesUntil(value: string | null | undefined) {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return null;
  return Math.max(0, Math.round((timestamp - Date.now()) / 60_000));
}

/** Departure countdown in words: "jetzt", "6 Min", "1 Std. 5 Min". */
export function departureCountdown(value: string | null | undefined) {
  const minutes = minutesUntil(value);
  if (minutes === null) return "--";
  if (minutes < 1) return "jetzt";
  if (minutes < 60) return `${minutes} Min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} Std. ${rest} Min` : `${hours} Std.`;
}

/** Delay of a live departure compared to the plan, in minutes (0 when on time or unknown). */
export function delayMinutes(planned: string | null | undefined, realtime: string | null | undefined) {
  if (!planned || !realtime) return 0;
  const diff = new Date(realtime).getTime() - new Date(planned).getTime();
  return Number.isNaN(diff) ? 0 : Math.max(0, Math.round(diff / 60_000));
}

/** Stop name without the city prefix and the bracket suffix. */
export function formatStopName(value: string | null | undefined) {
  if (!value) return "-";

  return value
    .replace(/^[^,]+,\s*/, "")
    .replace(/\s+\([^)]*\)$/, "")
    .trim();
}

/** Clock time ("18:54") of an ISO timestamp, "--:--" when missing. */
export function formatTime(value: string | null | undefined) {
  if (!value) return "--:--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

/** "heute", "morgen" or the short date of an ISO timestamp. */
export function formatDay(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (date.toDateString() === new Date().toDateString()) return "heute";
  if (date.toDateString() === tomorrow.toDateString()) return "morgen";
  return date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}

/** Countdown up to days ("in 6 Min", "in 2 Std. 5 Min", "in 1 Tag"). */
export function formatCountdown(value: string | null | undefined) {
  const minutes = minutesUntil(value);
  if (minutes === null) return "--";
  if (minutes < 1) return "jetzt";
  if (minutes < 60) return `in ${minutes} Min`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours < 24) return rest ? `in ${hours} Std. ${rest} Min` : `in ${hours} Std.`;

  const days = Math.floor(hours / 24);
  const dayHours = hours % 24;
  return dayHours ? `in ${days} T. ${dayHours} Std.` : `in ${days} T.`;
}

/** Short countdown for a list ("jetzt", "6 Min"), the clock time from an hour on. */
export function shortCountdown(value: string | null | undefined) {
  const minutes = minutesUntil(value);
  if (minutes === null) return "--";
  if (minutes < 1) return "jetzt";
  if (minutes < 60) return `${minutes} Min`;
  return formatTime(value);
}

/** Delay in words ("pünktlich", "+2 Min"). */
export function formatDelay(delay: number | null) {
  if (delay === null) return "Live unbekannt";
  if (delay === 0) return "pünktlich";
  return delay > 0 ? `+${delay} Min` : `${delay} Min`;
}

/** Distance in meters below one kilometer, otherwise in kilometers. Null when unknown. */
export function formatDistance(distanceKm: number | null | undefined) {
  if (typeof distanceKm !== "number") return null;
  if (distanceKm < 1) return `${Math.round(distanceKm * 1000)} m`;
  return `${distanceKm.toFixed(1).replace(".", ",")} km`;
}

/** Line label without the "S-Bahn" prefix, product name when the line is unknown. */
export function lineLabel(lineName: string | null | undefined, productName?: string | null) {
  return lineName?.replace(/^S-Bahn\s+/i, "").trim() || productName || "?";
}

export function connectionLabel(count: number) {
  return count === 1 ? "1 Verbindung" : `${count} Verbindungen`;
}

/** Realtime departure of a connection, the planned one without live data. */
export function departureOf(connection: TransitActiveConnection) {
  return connection.live?.realtimeDeparture ?? connection.live?.plannedDeparture ?? null;
}

function departureTimestamp(connection: TransitActiveConnection) {
  const value = departureOf(connection);
  const timestamp = value ? new Date(value).getTime() : Number.POSITIVE_INFINITY;
  return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
}

/** Connections of a place by their next departure, connections without live data last. */
export function sortByDeparture(connections: TransitActiveConnection[]) {
  return [...connections].sort((left, right) => departureTimestamp(left) - departureTimestamp(right));
}
