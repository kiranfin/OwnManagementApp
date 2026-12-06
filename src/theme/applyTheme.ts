import { Uniwind } from "uniwind";
import { themeVariables } from "./cssVariables";
import { AccentId, resolveTokens, ThemeMode } from "./palette";

const MODES: ThemeMode[] = ["light", "dark"];

/**
 * Pushes the chosen accent and mode into Uniwind. The accent colors and the re-hued neutrals
 * (paper, lines, text) are updated for both modes, so a later mode switch needs no second update
 * and classes and `useTokens()` always show the same colors.
 */
export function applyTheme(mode: ThemeMode, accent: AccentId) {
  for (const themeMode of MODES) {
    Uniwind.updateCSSVariables(themeMode, themeVariables(resolveTokens(themeMode, accent)));
  }
  Uniwind.setTheme(mode);
}
