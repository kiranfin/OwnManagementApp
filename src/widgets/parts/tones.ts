import type { HexColor } from "react-native-android-widget";
import { contrastRatio } from "../../theme/color";
import { isHexColor, userColorTones } from "../../theme/userColor";
import type { HexColor as AppHexColor } from "../../types/tag";
import type { WidgetColors } from "../theme";

/** The tag tones of the app plus `plain`, the gray pill of far away dates. */
export type PillTone = "accent" | "amber" | "blue" | "green" | "plain" | "plum" | "red" | "stone" | "teal" | AppHexColor;

/** Background and text color of a pill in this tone or picked color, the same pairs as in the app. */
export function pillColors(colors: WidgetColors, tone: PillTone): { background: HexColor; color: HexColor } {
  if (isHexColor(tone)) {
    // The widget colors carry no mode, a dark surface contrasts more with white than with black.
    const mode = contrastRatio(colors.surface, "#FFFFFF") > contrastRatio(colors.surface, "#000000") ? "dark" : "light";
    const tones = userColorTones(tone, mode);
    return { background: tones.soft, color: tones.text };
  }
  if (tone === "plain") return { background: colors.sunken, color: colors.soft };
  if (tone === "accent") return { background: colors.accSoft, color: colors.accT };
  return { background: colors[tone], color: colors[`${tone}T`] };
}
