export const sBahnLineColors: Record<string, string> = {
  S1: "#009A44",
  S2: "#E30613",
  S3: "#F39200",
  S4: "#005CA9",
  S5: "#00A3E0",
  S6: "#8B5A2B",
  S60: "#8B5A2B"
};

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
