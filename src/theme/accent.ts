import { contrastRatio, hexToHsv, hslToHex, hsvToHex, parseHex, rgbToHsl, type Hsv } from "./color.ts";
import { accentIds, accentPresets, type AccentId, type AccentTokens, type ThemeMode } from "./palette.ts";

/** The chosen accent: one of the named presets, or any color picked on the wheel. */
export type AccentChoice = { type: "preset"; id: AccentId } | ({ type: "custom" } & Hsv);

const DEFAULT_PRESET: AccentId = "tinte";

export const DEFAULT_ACCENT: AccentChoice = { type: "preset", id: DEFAULT_PRESET };

export const CUSTOM_ACCENT_NAME = "Eigene Farbe";

/** Minimum contrast for text on the accent and for accent text on its soft background (WCAG AA). */
const MIN_CONTRAST = 4.5;
const LIGHTNESS_STEP = 0.02;
const WHITE = "#FFFFFF";

/** Generated colors around the picked one: the dark text on a light accent and the soft background. */
const SHADES = {
  light: { ink: [0.5, 0.02], soft: { lightness: 0.92, maxSaturation: 0.45 } },
  dark: { ink: [0.55, 0.04], soft: { lightness: 0.17, maxSaturation: 0.3 } }
} as const;

/** In dark mode a picked color is lightened to at least this lightness (and kept below this saturation), like the presets. */
const DARK_MIN_LIGHTNESS = 0.68;
const DARK_MAX_SATURATION = 0.75;

/** Below this saturation a picked color has no usable hue (it is gray), so the neutrals are tinted less. Above it they get the full tint, like a preset. */
const GRAY_BELOW = 0.06;

/** Saturation and value of a custom accent that was stored with a hue only (storage version 2). */
const LEGACY_SATURATION = 0.71;
const LEGACY_VALUE = 0.65;

type Hsl = [hue: number, saturation: number, lightness: number];

function hslOf(hex: string): Hsl {
  return rgbToHsl(parseHex(hex) ?? [0, 0, 0]);
}

/**
 * Builds the four accent tokens for any picked color. Light mode uses the color itself, dark mode a lightened version.
 * Both are darkened or lightened further only when their text would not be readable.
 */
export function customAccentTokens(picked: Hsv, mode: ThemeMode): AccentTokens {
  const [hue, saturation, lightness] = hslOf(hsvToHex(picked));
  const shades = SHADES[mode];
  const [inkSaturation, inkLightness] = shades.ink;
  const darkInk = hslToHex(hue, inkSaturation, inkLightness);
  const textOn = (background: string) => (contrastRatio(WHITE, background) >= contrastRatio(darkInk, background) ? WHITE : darkInk);
  const accentSoft = hslToHex(hue, Math.min(saturation, shades.soft.maxSaturation), shades.soft.lightness);

  const start: Hsl =
    mode === "light" ? [hue, saturation, lightness] : [hue, Math.min(saturation, DARK_MAX_SATURATION), Math.max(lightness, DARK_MIN_LIGHTNESS)];
  const accent = walkLightness(start, mode, (color) => contrastRatio(textOn(color), color) >= MIN_CONTRAST);
  const accentText = walkLightness(hslOf(accent), mode, (color) => contrastRatio(color, accentSoft) >= MIN_CONTRAST);

  return { accent, accentSoft, accentText, onAccent: textOn(accent) };
}

/** Starts at a color and moves the lightness (darker in light mode, lighter in dark mode) until `isOk` accepts it. */
function walkLightness([hue, saturation, start]: Hsl, mode: ThemeMode, isOk: (color: string) => boolean): string {
  const direction = mode === "light" ? -1 : 1;
  const end = mode === "light" ? 0 : 1; // black or white always passes, so the walk ends there at the latest
  let lightness = start;
  let color = hslToHex(hue, saturation, lightness);
  while (!isOk(color) && lightness !== end) {
    lightness = Math.min(1, Math.max(0, lightness + direction * LIGHTNESS_STEP));
    color = hslToHex(hue, saturation, lightness);
  }
  return color;
}

/** Accent tokens of a choice in one mode. */
export function accentTokensOf(choice: AccentChoice, mode: ThemeMode): AccentTokens {
  return choice.type === "preset" ? accentPresets[choice.id][mode] : customAccentTokens(choice, mode);
}

/** The color of a choice as the wheel shows it (the light mode accent), to open the wheel where the current accent sits. */
export function accentHsv(choice: AccentChoice): Hsv {
  if (choice.type === "custom") return { hue: choice.hue, saturation: choice.saturation, value: choice.value };
  return hexToHsv(accentPresets[choice.id].light.accent) ?? { hue: 0, saturation: 0, value: 0 };
}

/** Hue of a choice in degrees, used to re-hue paper, lines and ink. */
export function accentHue(choice: AccentChoice): number {
  return accentHsv(choice).hue;
}

/** How strongly the neutrals take the accent hue: fully for presets and every picked color, only a (nearly) gray pick fades it out. */
export function accentTintScale(choice: AccentChoice): number {
  return choice.type === "preset" ? 1 : Math.min(1, choice.saturation / GRAY_BELOW);
}

export function accentName(choice: AccentChoice): string {
  return choice.type === "preset" ? accentPresets[choice.id].name : CUSTOM_ACCENT_NAME;
}

export function isSameAccent(first: AccentChoice, second: AccentChoice): boolean {
  if (first.type === "preset") return second.type === "preset" && first.id === second.id;
  return second.type === "custom" && first.hue === second.hue && first.saturation === second.saturation && first.value === second.value;
}

/** Closest preset for a hex color (RGB distance). */
function closestPreset(hex: string): AccentId {
  const target = parseHex(hex);
  if (!target) return DEFAULT_PRESET;

  let best: AccentId = DEFAULT_PRESET;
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

function isAccentId(value: unknown): value is AccentId {
  return accentIds.some((id) => id === value);
}

function unit(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
}

/**
 * Reads an accent from storage. Version 0 stored a hex value (mapped to the closest preset), version 1 a preset id,
 * version 2 a preset or a hue, version 3 a preset or a full color. Anything unreadable falls back to the default.
 */
export function parseStoredAccent(raw: unknown): AccentChoice {
  if (typeof raw === "string") {
    return isAccentId(raw) ? { type: "preset", id: raw } : { type: "preset", id: closestPreset(raw) };
  }
  if (typeof raw === "object" && raw !== null) {
    const choice = raw as { type?: unknown; id?: unknown; hue?: unknown; saturation?: unknown; value?: unknown };
    if (choice.type === "preset" && isAccentId(choice.id)) return { type: "preset", id: choice.id };
    if (choice.type === "custom" && typeof choice.hue === "number" && Number.isFinite(choice.hue)) {
      return {
        type: "custom",
        hue: ((choice.hue % 360) + 360) % 360,
        saturation: unit(choice.saturation, LEGACY_SATURATION),
        value: unit(choice.value, LEGACY_VALUE)
      };
    }
  }
  return DEFAULT_ACCENT;
}
