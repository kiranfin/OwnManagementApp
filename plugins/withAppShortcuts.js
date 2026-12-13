const { withAndroidManifest, withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

/**
 * Static launcher shortcuts (long press on the app icon). Android allows four, the app uses three. Each one opens a
 * deep link that `src/navigation/linking.ts` resolves, so the shortcuts and the widgets share the same routes.
 * Colors are the light tag tones of `src/theme/palette.ts`, icons are Lucide paths (24 units).
 */
const SHORTCUTS = [
  {
    icon: "ic_shortcut_todo",
    id: "new_todo",
    link: "todos?create=1",
    longLabel: "Neues Todo",
    shortLabel: "Neues Todo",
    tone: { background: "#DCE7F8", stroke: "#24508F" },
    paths: ["M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z", "m16 9-5.5 5.5L8 12"]
  },
  {
    icon: "ic_shortcut_water",
    id: "add_water",
    link: "health/wasser?add=250",
    longLabel: "250 ml Wasser eintragen",
    shortLabel: "Wasser +250 ml",
    tone: { background: "#D8ECEE", stroke: "#185E65" },
    paths: ["M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"]
  },
  {
    icon: "ic_shortcut_shopping",
    id: "shopping",
    link: "einkauf?create=1",
    longLabel: "Zum Einkauf hinzufügen",
    shortLabel: "Einkauf",
    tone: { background: "#DDEFE2", stroke: "#285E3B" },
    paths: ["M8 20a1 1 0 1 0 0 2a1 1 0 1 0 0-2z", "M19 20a1 1 0 1 0 0 2a1 1 0 1 0 0-2z", "M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"]
  }
];

const ICON_SIZE = 48;
const GLYPH_OFFSET = 12;

/** A round tinted background with the 24 unit glyph centered on it, as an Android vector drawable. */
function iconXml({ paths, tone }) {
  const glyph = paths
    .map(
      (data) => `        <path
            android:fillColor="#00000000"
            android:pathData="${data}"
            android:strokeColor="${tone.stroke}"
            android:strokeLineCap="round"
            android:strokeLineJoin="round"
            android:strokeWidth="2" />`
    )
    .join("\n");
  const half = ICON_SIZE / 2;

  return `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="${ICON_SIZE}dp"
    android:height="${ICON_SIZE}dp"
    android:viewportWidth="${ICON_SIZE}"
    android:viewportHeight="${ICON_SIZE}">
    <path
        android:fillColor="${tone.background}"
        android:pathData="M${half} 0a${half} ${half} 0 1 0 0 ${ICON_SIZE}a${half} ${half} 0 1 0 0-${ICON_SIZE}z" />
    <group android:translateX="${GLYPH_OFFSET}" android:translateY="${GLYPH_OFFSET}">
${glyph}
    </group>
</vector>
`;
}

/**
 * `res/xml/shortcuts.xml`. The target is this build's own activity, so the development variant opens itself.
 * Static shortcuts have no `android:rank` attribute (aapt refuses it), the launcher keeps the order of this file.
 */
function shortcutsXml({ applicationId, scheme }) {
  const entries = SHORTCUTS.map(
    (shortcut) => `    <shortcut
        android:shortcutId="${shortcut.id}"
        android:enabled="true"
        android:icon="@drawable/${shortcut.icon}"
        android:shortcutShortLabel="@string/shortcut_${shortcut.id}_short"
        android:shortcutLongLabel="@string/shortcut_${shortcut.id}_long">
        <intent
            android:action="android.intent.action.VIEW"
            android:data="${scheme}://${shortcut.link.replace(/&/g, "&amp;")}"
            android:targetClass="${applicationId}.MainActivity"
            android:targetPackage="${applicationId}" />
    </shortcut>`
  ).join("\n");

  return `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
${entries}
</shortcuts>
`;
}

function escapeXml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/'/g, "\\'");
}

/** The labels as string resources (a shortcut label has to be a reference). */
function stringsXml() {
  const items = SHORTCUTS.flatMap((shortcut) => [
    `    <string name="shortcut_${shortcut.id}_short">${escapeXml(shortcut.shortLabel)}</string>`,
    `    <string name="shortcut_${shortcut.id}_long">${escapeXml(shortcut.longLabel)}</string>`
  ]).join("\n");

  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
${items}
</resources>
`;
}

const SHORTCUTS_META = "android.app.shortcuts";

/** Registers `@xml/shortcuts` on the main activity (the one with the launcher intent filter). */
function withShortcutsMeta(config) {
  return withAndroidManifest(config, (modConfig) => {
    const activities = modConfig.modResults.manifest.application?.[0]?.activity ?? [];
    const main = activities.find((activity) => activity.$["android:name"] === ".MainActivity") ?? activities[0];
    if (!main) throw new Error("withAppShortcuts: no activity in AndroidManifest.xml");

    const meta = (main["meta-data"] ?? []).filter((entry) => entry.$["android:name"] !== SHORTCUTS_META);
    meta.push({ $: { "android:name": SHORTCUTS_META, "android:resource": "@xml/shortcuts" } });
    main["meta-data"] = meta;
    return modConfig;
  });
}

/** Writes the shortcut list, the labels and the three icons into the generated Android project. */
function withShortcutFiles(config) {
  return withDangerousMod(config, [
    "android",
    (modConfig) => {
      const res = path.join(modConfig.modRequest.platformProjectRoot, "app/src/main/res");
      const applicationId = modConfig.android?.package;
      const scheme = Array.isArray(modConfig.scheme) ? modConfig.scheme[0] : modConfig.scheme;
      if (!applicationId || !scheme) throw new Error("withAppShortcuts: android.package and scheme are required");

      for (const dir of ["drawable", "values", "xml"]) fs.mkdirSync(path.join(res, dir), { recursive: true });
      for (const shortcut of SHORTCUTS) fs.writeFileSync(path.join(res, "drawable", `${shortcut.icon}.xml`), iconXml(shortcut));
      fs.writeFileSync(path.join(res, "values", "shortcut_strings.xml"), stringsXml());
      fs.writeFileSync(path.join(res, "xml", "shortcuts.xml"), shortcutsXml({ applicationId, scheme }));
      return modConfig;
    }
  ]);
}

module.exports = function withAppShortcuts(config) {
  return withShortcutFiles(withShortcutsMeta(config));
};
module.exports.SHORTCUTS = SHORTCUTS;
module.exports.iconXml = iconXml;
module.exports.shortcutsXml = shortcutsXml;
module.exports.stringsXml = stringsXml;
