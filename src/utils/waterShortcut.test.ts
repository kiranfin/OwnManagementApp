import { WaterEntry } from "../types";
import { createOnceGuard, latestWaterOf, shortcutMl } from "./waterShortcut";

describe("shortcutMl", () => {
  it("accepts a sensible amount as text or number", () => {
    expect(shortcutMl("250")).toBe(250);
    expect(shortcutMl(500)).toBe(500);
  });

  it("rejects everything else", () => {
    for (const value of [undefined, null, "", "abc", "0", "-5", "2.5", "1001", "1e3x", Number.NaN, {}]) {
      expect(shortcutMl(value)).toBeNull();
    }
  });
});

describe("createOnceGuard", () => {
  it("lets a link through once and blocks the same link again", () => {
    const guard = createOnceGuard();

    expect(guard.take(250)).toBe(true);
    expect(guard.take(250)).toBe(false);
    expect(guard.take(250)).toBe(false);
  });

  it("counts the next tap after the params were cleared", () => {
    const guard = createOnceGuard();
    guard.take(250);
    guard.reset();

    expect(guard.take(250)).toBe(true);
  });
});

describe("latestWaterOf", () => {
  const entry = (id: string, ml: number, kind: WaterEntry["kind"] = "WATER"): WaterEntry => ({ createdAt: "2026-12-13T10:00:00Z", day: "2026-12-13", id, kind, ml });

  it("finds the newest plain water entry with that amount", () => {
    expect(latestWaterOf([entry("a", 250), entry("b", 500), entry("c", 250), entry("d", 250, "COFFEE")], 250)?.id).toBe("c");
  });

  it("is null when nothing matches", () => {
    expect(latestWaterOf([entry("a", 500)], 250)).toBeNull();
  });
});
