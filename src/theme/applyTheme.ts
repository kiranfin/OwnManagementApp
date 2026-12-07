import { Uniwind } from "uniwind";
import { themeVariables } from "./cssVariables";
import { AccentChoice } from "./accent";
import { ThemeMode } from "./palette";
import { resolveTokens } from "./resolveTokens";

const MODES: ThemeMode[] = ["light", "dark"];

/**
 * Pushes the chosen accent and mode into Uniwind. The accent colors and the re-hued neutrals
 * (paper, lines, text) are updated for both modes, so a later mode switch needs no second update
 * and classes and `useTokens()` always show the same colors.
 */
export function applyTheme(mode: ThemeMode, accent: AccentChoice) {
  for (const themeMode of MODES) {
    Uniwind.updateCSSVariables(themeMode, themeVariables(resolveTokens(themeMode, accent)));
  }
  Uniwind.setTheme(mode);
}
