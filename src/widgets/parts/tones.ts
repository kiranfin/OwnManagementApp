import type { HexColor } from "react-native-android-widget";
import type { WidgetColors } from "../theme";

/** The tag tones of the app plus `plain`, the gray pill of far away dates. */
export type PillTone = "accent" | "amber" | "blue" | "green" | "plain" | "plum" | "red" | "stone" | "teal";

/** Background and text color of a pill in this tone, the same pairs as the tag colors of the app. */
export function pillColors(colors: WidgetColors, tone: PillTone): { background: HexColor; color: HexColor } {
  if (tone === "plain") return { background: colors.sunken, color: colors.soft };
  if (tone === "accent") return { background: colors.accSoft, color: colors.accT };
  return { background: colors[tone], color: colors[`${tone}T`] };
}
