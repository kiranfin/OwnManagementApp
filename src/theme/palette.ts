/**
 * Design tokens of the warm notebook system (Design System artifact, tokens.json).
 * This file is the single source: `scripts/generate-theme-css.mts` writes the CSS variables
 * from it and `useTokens()` reads it, so classes and plain values can never drift apart.
 */

export type ThemeMode = "light" | "dark";

export const accentIds = ["tinte", "salbei", "mohn", "senf", "pflaume", "petrol"] as const;
export type AccentId = (typeof accentIds)[number];

export const DEFAULT_ACCENT: AccentId = "tinte";

export type AccentTokens = {
  accent: string;
  accentSoft: string;
  accentText: string;
  onAccent: string;
};

/** Every color that does not depend on the accent preset. */
export type BaseTokens = {
  paper: string;
  surface: string;
  surfaceSunken: string;
  line: string;
  lineStrong: string;
  dot: string;
  ink: string;
  inkSoft: string;
  inkMuted: string;
  inkFaint: string;
  success: string;
  successSoft: string;
  successText: string;
  onSuccess: string;
  warning: string;
  warningSoft: string;
  warningText: string;
  onWarning: string;
  danger: string;
  dangerSoft: string;
  dangerText: string;
  onDanger: string;
  saturday: string;
  sunday: string;
  tagBlue: string;
  tagBlueText: string;
  tagGreen: string;
  tagGreenText: string;
  tagAmber: string;
  tagAmberText: string;
  tagRed: string;
  tagRedText: string;
  tagPlum: string;
  tagPlumText: string;
  tagTeal: string;
  tagTealText: string;
  tagStone: string;
  tagStoneText: string;
  scrim: string;
};

export const baseTokens: Record<ThemeMode, BaseTokens> = {
  light: {
    paper: "#F6F4F0",
    surface: "#FAF8F4",
    surfaceSunken: "#EEEBE5",
    line: "#E3DED6",
    lineStrong: "#8E867A",
    dot: "#D8D2C7",
    ink: "#24211D",
    inkSoft: "#4B463F",
    inkMuted: "#6B645B",
    inkFaint: "#A29A8F",
    success: "#2F7A4B",
    successSoft: "#E3F1E7",
    successText: "#2A6B42",
    onSuccess: "#FFFFFF",
    warning: "#A85C08",
    warningSoft: "#FBEBD7",
    warningText: "#975209",
    onWarning: "#FFFFFF",
    danger: "#C23B2E",
    dangerSoft: "#F9E2DF",
    dangerText: "#AA3327",
    onDanger: "#FFFFFF",
    saturday: "#2F5FB8",
    sunday: "#BF3A2D",
    tagBlue: "#DCE7F8",
    tagBlueText: "#24508F",
    tagGreen: "#DDEFE2",
    tagGreenText: "#285E3B",
    tagAmber: "#F8E8CC",
    tagAmberText: "#7A4A06",
    tagRed: "#F8E0DC",
    tagRedText: "#9A2F23",
    tagPlum: "#EFE0EA",
    tagPlumText: "#753A62",
    tagTeal: "#D8ECEE",
    tagTealText: "#185E65",
    tagStone: "#EAE6DF",
    tagStoneText: "#4B463F",
    scrim: "rgba(22, 20, 18, 0.44)"
  },
  dark: {
    paper: "#161412",
    surface: "#201D1A",
    surfaceSunken: "#2A2723",
    line: "#34302B",
    lineStrong: "#7A7268",
    dot: "#3A352F",
    ink: "#F3EFE9",
    inkSoft: "#D2CBC1",
    inkMuted: "#A2998D",
    inkFaint: "#6F675E",
    success: "#79C795",
    successSoft: "#1A2C21",
    successText: "#8ED3A6",
    onSuccess: "#0E2016",
    warning: "#F0A657",
    warningSoft: "#35260F",
    warningText: "#F3B676",
    onWarning: "#2A1A05",
    danger: "#F08679",
    dangerSoft: "#3A1D1A",
    dangerText: "#F49A8F",
    onDanger: "#2B0C08",
    saturday: "#8EB0F0",
    sunday: "#F08679",
    tagBlue: "#1E2C44",
    tagBlueText: "#A9C3F2",
    tagGreen: "#1B2E22",
    tagGreenText: "#A3D8B5",
    tagAmber: "#352710",
    tagAmberText: "#F1C27E",
    tagRed: "#3B1E1A",
    tagRedText: "#F4A59A",
    tagPlum: "#33202D",
    tagPlumText: "#E3B0D2",
    tagTeal: "#152A2C",
    tagTealText: "#92D3D9",
    tagStone: "#2C2824",
    tagStoneText: "#D2CBC1",
    scrim: "rgba(0, 0, 0, 0.6)"
  }
};

export const accentPresets: Record<AccentId, { name: string } & Record<ThemeMode, AccentTokens>> = {
  tinte: {
    name: "Tinte",
    light: { accent: "#2E55A3", accentSoft: "#E4EAF6", accentText: "#2E55A3", onAccent: "#FFFFFF" },
    dark: { accent: "#8DAAE6", accentSoft: "#1F2A40", accentText: "#9DB6EC", onAccent: "#0F1A30" }
  },
  salbei: {
    name: "Salbei",
    light: { accent: "#3D7356", accentSoft: "#E2EEE6", accentText: "#386A4F", onAccent: "#FFFFFF" },
    dark: { accent: "#8CC4A3", accentSoft: "#1B2B22", accentText: "#9BCDB0", onAccent: "#0E1F15" }
  },
  mohn: {
    name: "Mohn",
    light: { accent: "#C2412B", accentSoft: "#F8E3DE", accentText: "#AF3925", onAccent: "#FFFFFF" },
    dark: { accent: "#F08A72", accentSoft: "#3A1F19", accentText: "#F59C86", onAccent: "#2A0E08" }
  },
  senf: {
    name: "Senf",
    light: { accent: "#D99A2B", accentSoft: "#F7ECD6", accentText: "#8A5B0C", onAccent: "#2A1C05" },
    dark: { accent: "#E5B055", accentSoft: "#33270F", accentText: "#EBC07A", onAccent: "#2A1C05" }
  },
  pflaume: {
    name: "Pflaume",
    light: { accent: "#84406E", accentSoft: "#F1E3EC", accentText: "#84406E", onAccent: "#FFFFFF" },
    dark: { accent: "#D99AC4", accentSoft: "#33202C", accentText: "#E2ABCF", onAccent: "#2A1022" }
  },
  petrol: {
    name: "Petrol",
    light: { accent: "#1D6F77", accentSoft: "#DDEEEF", accentText: "#1A6870", onAccent: "#FFFFFF" },
    dark: { accent: "#7CC7CE", accentSoft: "#16292B", accentText: "#8FD1D7", onAccent: "#0B2124" }
  }
};

/** All resolved token values for one mode and accent. */
export type Tokens = BaseTokens & AccentTokens & { focus: string };

/** Neutral tokens that take the hue of the accent, so paper, lines and text follow the chosen color. */
const NEUTRAL_KEYS = [
  "paper",
  "surface",
  "surfaceSunken",
  "line",
  "lineStrong",
  "dot",
  "ink",
  "inkSoft",
  "inkMuted",
  "inkFaint",
  "tagStone",
  "tagStoneText"
] as const satisfies readonly (keyof BaseTokens)[];

/** How much of the original warm saturation is kept after the re-hue. */
const TINT_STRENGTH = 0.8;

/** Merges base tokens with an accent preset and re-hues the neutrals to it. `focus` follows the accent text color. */
export function resolveTokens(mode: ThemeMode, accent: AccentId): Tokens {
  const preset = accentPresets[accent][mode];
  const hue = hueOf(accentPresets[accent].light.accent);
  const base = { ...baseTokens[mode] };
  for (const key of NEUTRAL_KEYS) {
    base[key] = rehue(base[key], hue);
  }
  return { ...base, ...preset, focus: preset.accentText };
}

/** Closest accent preset for an old persisted hex accent (RGB distance). */
export function closestAccent(hex: string): AccentId {
  const target = parseHex(hex);
  if (!target) return DEFAULT_ACCENT;

  let best: AccentId = DEFAULT_ACCENT;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const id of accentIds) {
    const candidate = parseHex(accentPresets[id].light.accent);
    if (!candidate) continue;
    const distance = candidate.reduce((sum, channel, index) => sum + (channel - target[index]) ** 2, 0);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = id;
    }
  }
  return best;
}

function parseHex(hex: string): [number, number, number] | null {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) return null;
  return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)];
}

function hueOf(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  return rgbToHsl(rgb)[0];
}

/** Moves a color to another hue and keeps its lightness, so contrast stays as designed. */
function rehue(hex: string, hue: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const [, saturation, lightness] = rgbToHsl(rgb);
  return hslToHex(hue, saturation * TINT_STRENGTH, lightness);
}

function rgbToHsl([red, green, blue]: [number, number, number]): [number, number, number] {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) return [0, 0, lightness];

  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue: number;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  return [(hue * 60 + 360) % 360, saturation, lightness];
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lightness - chroma / 2;
  const sector = Math.floor(hue / 60) % 6;
  const [r, g, b] = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x]
  ][sector];
  const toHex = (value: number) =>
    Math.round((value + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}
