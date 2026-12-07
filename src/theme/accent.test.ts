import { accentHsv, accentTintScale, customAccentTokens, DEFAULT_ACCENT, isSameAccent, parseStoredAccent } from "./accent";
import { contrastRatio, hexToHsv, hsvToHex, hueOf, perceivedChroma, type Hsv } from "./color";
import { ThemeMode } from "./palette";
import { resolveTokens } from "./resolveTokens";

const MODES: ThemeMode[] = ["light", "dark"];
const MIN_CONTRAST = 4.5;

/** A grid over the whole picker: every 15 degrees of hue, all saturation and brightness steps. */
function allPickerColors(): Hsv[] {
  const colors: Hsv[] = [];
  for (let hue = 0; hue < 360; hue += 15) {
    for (const saturation of [0, 0.25, 0.5, 0.75, 1]) {
      for (const value of [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1]) colors.push({ hue, saturation, value });
    }
  }
  return colors;
}

describe("color conversion", () => {
  it("round trips HSV through hex", () => {
    for (const color of [{ hue: 210, saturation: 0.6, value: 0.7 }, { hue: 40, saturation: 1, value: 1 }, { hue: 300, saturation: 0.2, value: 0.4 }]) {
      const back = hexToHsv(hsvToHex(color));
      expect(Math.abs((back?.hue ?? 0) - color.hue)).toBeLessThan(2);
      expect(Math.abs((back?.saturation ?? 0) - color.saturation)).toBeLessThan(0.02);
      expect(Math.abs((back?.value ?? 0) - color.value)).toBeLessThan(0.02);
    }
  });

  it("maps the corners of the square to white, black and the pure hue", () => {
    expect(hsvToHex({ hue: 0, saturation: 0, value: 1 })).toBe("#FFFFFF");
    expect(hsvToHex({ hue: 120, saturation: 1, value: 0 })).toBe("#000000");
    expect(hsvToHex({ hue: 0, saturation: 1, value: 1 })).toBe("#FF0000");
  });
});

describe("customAccentTokens", () => {
  it.each(MODES)("keeps button text and accent text readable for every picked color in %s mode", (mode) => {
    for (const color of allPickerColors()) {
      const tokens = customAccentTokens(color, mode);
      expect(contrastRatio(tokens.onAccent, tokens.accent)).toBeGreaterThanOrEqual(MIN_CONTRAST);
      expect(contrastRatio(tokens.accentText, tokens.accentSoft)).toBeGreaterThanOrEqual(MIN_CONTRAST);
    }
  });

  it("uses the picked color as is in light mode when it is readable", () => {
    const picked = { hue: 220, saturation: 0.7, value: 0.6 };
    expect(customAccentTokens(picked, "light").accent).toBe(hsvToHex(picked));
  });

  it("lightens dark colors in dark mode", () => {
    const picked = { hue: 220, saturation: 0.7, value: 0.3 };
    const light = hexToHsv(customAccentTokens(picked, "dark").accent);
    expect(light?.value ?? 0).toBeGreaterThan(0.6);
  });
});

describe("resolveTokens", () => {
  it("re-hues the neutrals to the picked hue", () => {
    const tokens = resolveTokens("light", { type: "custom", hue: 120, saturation: 0.7, value: 0.6 });
    expect(Math.abs(hueOf(tokens.paper) - 120)).toBeLessThan(8);
  });

  it("tints the background about equally strong for every hue", () => {
    const chromas = [];
    for (let hue = 0; hue < 360; hue += 15) {
      chromas.push(perceivedChroma(resolveTokens("light", { type: "custom", hue, saturation: 0.7, value: 0.7 }).paper));
    }
    expect(Math.min(...chromas)).toBeGreaterThan(2.2);
    expect(Math.max(...chromas) / Math.min(...chromas)).toBeLessThan(1.7);
  });

  it.each(MODES)("keeps body and muted text readable on the paper for every hue in %s mode", (mode) => {
    for (let hue = 0; hue < 360; hue += 5) {
      const tokens = resolveTokens(mode, { type: "custom", hue, saturation: 0.7, value: 0.7 });
      expect(contrastRatio(tokens.ink, tokens.paper)).toBeGreaterThanOrEqual(MIN_CONTRAST);
      expect(contrastRatio(tokens.inkMuted, tokens.paper)).toBeGreaterThanOrEqual(MIN_CONTRAST);
    }
  });

  it("keeps the preset colors unchanged", () => {
    expect(resolveTokens("light", DEFAULT_ACCENT).accent).toBe("#2E55A3");
  });

  it("tints the neutrals as strongly for a pale picked color as for a preset", () => {
    expect(accentTintScale({ type: "custom", hue: 200, saturation: 0.3, value: 0.5 })).toBe(1);
    expect(accentTintScale({ type: "custom", hue: 200, saturation: 1, value: 0.5 })).toBe(1);
  });

  it("leaves the neutrals neutral only for a gray pick without a hue", () => {
    expect(accentTintScale({ type: "custom", hue: 0, saturation: 0, value: 0.5 })).toBe(0);
  });
});

describe("parseStoredAccent", () => {
  it("reads a preset id from version 1", () => {
    expect(parseStoredAccent("mohn")).toEqual({ type: "preset", id: "mohn" });
  });

  it("maps a hex value from version 0 to the closest preset", () => {
    expect(parseStoredAccent("#C2412B")).toEqual({ type: "preset", id: "mohn" });
  });

  it("reads a full custom color and wraps the hue", () => {
    expect(parseStoredAccent({ type: "custom", hue: 370, saturation: 0.4, value: 0.9 })).toEqual({ type: "custom", hue: 10, saturation: 0.4, value: 0.9 });
  });

  it("gives a custom color that was stored with a hue only (version 2) default saturation and value", () => {
    const accent = parseStoredAccent({ type: "custom", hue: 40 });
    expect(accent).toMatchObject({ type: "custom", hue: 40 });
    expect(accentHsv(accent).saturation).toBeGreaterThan(0.5);
  });

  it("clamps saturation and value into range", () => {
    expect(parseStoredAccent({ type: "custom", hue: 0, saturation: 4, value: -1 })).toEqual({ type: "custom", hue: 0, saturation: 1, value: 0 });
  });

  it.each([undefined, null, 5, { type: "custom", hue: "red" }, { type: "preset", id: "nope" }])("falls back to the default for %p", (raw) => {
    expect(parseStoredAccent(raw)).toEqual(DEFAULT_ACCENT);
  });
});

describe("accent helpers", () => {
  it("compares choices by value", () => {
    const first = { type: "custom", hue: 40, saturation: 0.5, value: 0.5 } as const;
    expect(isSameAccent(first, { ...first })).toBe(true);
    expect(isSameAccent(first, { ...first, value: 0.6 })).toBe(false);
    expect(isSameAccent(first, DEFAULT_ACCENT)).toBe(false);
  });

  it("opens the picker where a preset sits", () => {
    const hsv = accentHsv(DEFAULT_ACCENT);
    expect(hsvToHex(hsv)).toBe("#2E55A3");
  });
});
