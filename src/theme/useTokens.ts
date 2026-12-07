import { useThemeStore } from "../store/theme.store";
import { Tokens } from "./palette";
import { resolveTokens } from "./resolveTokens";

/**
 * Resolved color values for places that cannot use classes: status bar, navigation theme,
 * SVG charts and animated colors. Same source as the CSS variables (`palette.ts`).
 */
export function useTokens(): Tokens {
  const mode = useThemeStore((state) => state.mode);
  const accent = useThemeStore((state) => state.accent);

  return resolveTokens(mode, accent);
}
