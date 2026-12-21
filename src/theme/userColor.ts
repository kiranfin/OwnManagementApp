import type { HexColor } from "../types/tag";
import { customAccentTokens } from "./accent";
import { hexToHsv } from "./color";
import type { ThemeMode } from "./palette";

export const isHexColor = (color: string): color is HexColor => color.startsWith("#");

/**
 * The three tones of a picked color: `ink` for dots, icons and edges, `soft` for the tinted box and `text` on it.
 * Built like a custom accent, so the text stays readable for every color of the wheel in both modes.
 */
export function userColorTones(color: HexColor, mode: ThemeMode): { ink: HexColor; soft: HexColor; text: HexColor } {
  const tokens = customAccentTokens(hexToHsv(color) ?? { hue: 0, saturation: 0, value: 0.5 }, mode);
  return { ink: color, soft: tokens.accentSoft as HexColor, text: tokens.accentText as HexColor };
}
