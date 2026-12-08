import { Tokens } from "../../theme/palette";
import { HouseholdStatusTone } from "./householdTask";

/** Soft background of a tile and of the icon in the sheet, per status tone. Full class names, so Uniwind finds them. */
export const statusSurfaceClass: Record<HouseholdStatusTone, string> = {
  danger: "bg-danger-soft",
  warning: "bg-warning-soft",
  success: "bg-success-soft",
  neutral: "bg-surface-sunken"
};

/** `Text` tone of the status line. */
export const statusTextTone = {
  danger: "danger",
  warning: "warning",
  success: "success",
  neutral: "muted"
} as const satisfies Record<HouseholdStatusTone, string>;

/** Icon color for a status tone. */
export function statusInk(tone: HouseholdStatusTone, tokens: Tokens) {
  if (tone === "danger") return tokens.dangerText;
  if (tone === "warning") return tokens.warningText;
  if (tone === "success") return tokens.successText;
  return tokens.inkSoft;
}
