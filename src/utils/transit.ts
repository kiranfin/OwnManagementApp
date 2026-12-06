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
