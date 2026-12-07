/** Small color helpers for the theme. No imports, so the theme build script can load this file with plain Node. */

export type Rgb = [number, number, number];

/** `#RRGGBB` to channels, or null for anything else. */
export function parseHex(hex: string): Rgb | null {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) return null;
  return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)];
}

/** Hue in degrees (0 to 360), saturation and lightness as 0 to 1. */
export function rgbToHsl([red, green, blue]: Rgb): [number, number, number] {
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

/** Any hue in degrees (it is wrapped into 0 to 360), saturation and lightness as 0 to 1. */
export function hslToHex(hue: number, saturation: number, lightness: number): string {
  const wrapped = ((hue % 360) + 360) % 360;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((wrapped / 60) % 2) - 1));
  const m = lightness - chroma / 2;
  const [r, g, b] = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x]
  ][Math.floor(wrapped / 60) % 6];
  const toHex = (value: number) =>
    Math.round((value + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/** A color as picked on the wheel: hue in degrees (0 to 360), saturation and value (brightness) as 0 to 1. */
export type Hsv = { hue: number; saturation: number; value: number };

/** Hex color of an HSV value. */
export function hsvToHex({ hue, saturation, value }: Hsv): string {
  const lightness = value * (1 - saturation / 2);
  const hslSaturation = lightness === 0 || lightness === 1 ? 0 : (value - lightness) / Math.min(lightness, 1 - lightness);
  return hslToHex(hue, hslSaturation, lightness);
}

/** HSV value of a hex color, null for anything that is not a hex color. */
export function hexToHsv(hex: string): Hsv | null {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  const [hue, saturation, lightness] = rgbToHsl(rgb);
  const value = lightness + saturation * Math.min(lightness, 1 - lightness);
  return { hue, saturation: value === 0 ? 0 : 2 * (1 - lightness / value), value };
}

/** Hue of a hex color in degrees, 0 for anything that is not a hex color. */
export function hueOf(hex: string): number {
  const rgb = parseHex(hex);
  return rgb ? rgbToHsl(rgb)[0] : 0;
}

/** WCAG contrast ratio between two hex colors (1 to 21). */
export function contrastRatio(first: string, second: string): number {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function linearChannels(hex: string): Rgb {
  const rgb = parseHex(hex) ?? [0, 0, 0];
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return [r, g, b];
}

function luminance(hex: string): number {
  const [r, g, b] = linearChannels(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * How colorful a color looks (CIE Lab chroma). Unlike HSL saturation it is comparable across hues:
 * at the same saturation, green and magenta look far more tinted than red or cyan.
 */
export function perceivedChroma(hex: string): number {
  const [r, g, b] = linearChannels(hex);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return Math.hypot(500 * (f(x) - f(y)), 200 * (f(y) - f(z)));
}

const CHROMA_SEARCH_STEPS = 14;

/** The color of a hue and HSL lightness whose perceived chroma is `chroma` (as close as the gamut allows). */
export function hexWithChroma(hue: number, lightness: number, chroma: number): string {
  let low = 0;
  let high = 1;
  for (let step = 0; step < CHROMA_SEARCH_STEPS; step += 1) {
    const middle = (low + high) / 2;
    if (perceivedChroma(hslToHex(hue, middle, lightness)) < chroma) low = middle;
    else high = middle;
  }
  // 8-bit rounding makes the chroma jump in steps (very dark colors), so take the neighbour that lands closer.
  const below = hslToHex(hue, low, lightness);
  const above = hslToHex(hue, high, lightness);
  return Math.abs(perceivedChroma(below) - chroma) <= Math.abs(perceivedChroma(above) - chroma) ? below : above;
}
