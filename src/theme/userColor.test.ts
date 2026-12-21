import { contrastRatio } from "./color";
import { isHexColor, userColorTones } from "./userColor";

describe("userColorTones", () => {
  it("keeps the picked color as ink and keeps the text readable on the box", () => {
    for (const color of ["#FFFF00", "#000000", "#FFFFFF", "#3366CC"] as const) {
      for (const mode of ["light", "dark"] as const) {
        const tones = userColorTones(color, mode);
        expect(tones.ink).toBe(color);
        expect(contrastRatio(tones.text, tones.soft)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("tells picked colors from named ones", () => {
    expect(isHexColor("#3366CC")).toBe(true);
    expect(isHexColor("BLUE")).toBe(false);
  });
});
