import { Uniwind } from "uniwind";
import { AccentId, accentPresets, ThemeMode } from "./palette";

const MODES: ThemeMode[] = ["light", "dark"];

/** CSS variables that differ between accent presets (see global.css). */
function accentVariables(accent: AccentId, mode: ThemeMode): Record<string, string> {
  const tokens = accentPresets[accent][mode];

  return {
    "--accent": tokens.accent,
    "--accent-foreground": tokens.onAccent,
    "--accent-soft": tokens.accentSoft,
    "--accent-text": tokens.accentText,
    "--focus": tokens.accentText,
    "--link": tokens.accentText
  };
}

/**
 * Pushes the chosen accent and mode into Uniwind. Both modes get the accent values so a later
 * mode switch needs no second update. Classes and `useTokens()` then show the same colors.
 */
export function applyTheme(mode: ThemeMode, accent: AccentId) {
  for (const themeMode of MODES) {
    Uniwind.updateCSSVariables(themeMode, accentVariables(accent, themeMode));
  }
  Uniwind.setTheme(mode);
}
