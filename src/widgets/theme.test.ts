import { DEFAULT_ACCENT } from "../theme/accent";
import { resolveTokens } from "../theme/resolveTokens";
import { widgetColors } from "./theme";

describe("widgetColors", () => {
  it("takes every color from the tokens of the chosen mode", () => {
    const tokens = resolveTokens("dark", DEFAULT_ACCENT);
    const colors = widgetColors("dark", DEFAULT_ACCENT);

    expect(colors.surface).toBe(tokens.surface);
    expect(colors.sunken).toBe(tokens.surfaceSunken);
    expect(colors.strong).toBe(tokens.lineStrong);
    expect(colors.accT).toBe(tokens.accentText);
    expect(colors.onAcc).toBe(tokens.onAccent);
    expect(colors.blueT).toBe(tokens.tagBlueText);
    expect(colors.bad).toBe(tokens.dangerText);
    expect(colors.sat).toBe(tokens.saturday);
  });

  it("differs between light and dark", () => {
    expect(widgetColors("light", DEFAULT_ACCENT).surface).not.toBe(widgetColors("dark", DEFAULT_ACCENT).surface);
  });

  it("only returns six digit hex colors, which is what the widget library draws", () => {
    for (const mode of ["light", "dark"] as const) {
      for (const color of Object.values(widgetColors(mode, DEFAULT_ACCENT))) {
        expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
    }
  });
});
