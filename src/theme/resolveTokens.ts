import { accentHue, accentTintScale, accentTokensOf, type AccentChoice } from "./accent.ts";
import { hexWithChroma, hslToHex, parseHex, perceivedChroma, rgbToHsl } from "./color.ts";
import { baseTokens, type BaseTokens, type ThemeMode, type Tokens } from "./palette.ts";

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

/** How much of the original warm tint is kept (before the accent scales it). */
const TINT_STRENGTH = 0.8;

/**
 * The hue whose tint the others are matched to. Green and magenta look the most tinted at equal HSL saturation, so every
 * other hue is raised to their level and no accent ends up with an invisible background tint.
 */
const REFERENCE_HUE = 120;

const MAX_CACHED = 32;
const cache = new Map<string, Tokens>();

/** Merges base tokens with an accent and re-hues the neutrals to it. `focus` follows the accent text color. */
export function resolveTokens(mode: ThemeMode, accent: AccentChoice): Tokens {
  const key = `${mode}:${JSON.stringify(accent)}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const accentTokens = accentTokensOf(accent, mode);
  const hue = accentHue(accent);
  const strength = TINT_STRENGTH * accentTintScale(accent);
  const base = { ...baseTokens[mode] };
  for (const neutral of NEUTRAL_KEYS) {
    base[neutral] = rehue(base[neutral], hue, strength);
  }
  const tokens = { ...base, ...accentTokens, focus: accentTokens.accentText };

  if (cache.size >= MAX_CACHED) cache.clear();
  cache.set(key, tokens);
  return tokens;
}

/** Moves a color to another hue and keeps its lightness and, by perceived chroma, the strength of its tint. */
function rehue(hex: string, hue: number, strength: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const [, saturation, lightness] = rgbToHsl(rgb);
  const reference = perceivedChroma(hslToHex(REFERENCE_HUE, saturation, lightness));
  return hexWithChroma(hue, lightness, reference * strength);
}
