const { describe, expect, it } = require("@jest/globals");
const { SHORTCUTS, iconXml, shortcutsXml, stringsXml } = require("./withAppShortcuts");

describe("withAppShortcuts", () => {
  it("keeps within the four static shortcuts Android allows", () => {
    expect(SHORTCUTS.length).toBeLessThanOrEqual(4);
    expect(new Set(SHORTCUTS.map((shortcut) => shortcut.id)).size).toBe(SHORTCUTS.length);
  });

  it("opens each deep link in this build's own activity", () => {
    const xml = shortcutsXml({ applicationId: "com.ownmanagement.app.dev", scheme: "ownmanagement-dev" });

    expect(xml).toContain('android:data="ownmanagement-dev://todos?create=1"');
    expect(xml).toContain('android:data="ownmanagement-dev://health/wasser?add=250"');
    expect(xml).toContain('android:data="ownmanagement-dev://einkauf?create=1"');
    expect(xml.match(/android:targetPackage="com\.ownmanagement\.app\.dev"/g)).toHaveLength(SHORTCUTS.length);
    expect(xml).toContain('android:targetClass="com.ownmanagement.app.dev.MainActivity"');
  });

  it("only uses attributes aapt accepts for static shortcuts", () => {
    // Regression: android:rank exists only on ShortcutInfo at runtime, aapt failed the release build with it.
    expect(shortcutsXml({ applicationId: "a.b", scheme: "x" })).not.toContain("android:rank");
  });

  it("references a label and an icon for every shortcut that exist", () => {
    const xml = shortcutsXml({ applicationId: "a.b", scheme: "x" });
    const strings = stringsXml();

    for (const shortcut of SHORTCUTS) {
      expect(xml).toContain(`@drawable/${shortcut.icon}`);
      expect(strings).toContain(`name="shortcut_${shortcut.id}_short"`);
      expect(strings).toContain(`name="shortcut_${shortcut.id}_long"`);
    }
  });

  it("draws every icon on a tinted circle with the glyph centered", () => {
    for (const shortcut of SHORTCUTS) {
      const xml = iconXml(shortcut);

      expect(xml).toContain(shortcut.tone.background);
      expect(xml).toContain(shortcut.tone.stroke);
      expect(xml).toContain('android:translateX="12"');
    }
  });
});
