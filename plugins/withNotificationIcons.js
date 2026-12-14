const { withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

/**
 * Small notification icons per type, as Android vector drawables (Lucide, 24 units, white strokes). Android only uses the
 * shape of a small icon and paints it in the notification color. The names must match `smallIcon` in
 * `src/notifications/notificationKinds.ts`. The circle of "circle-check" is written as two arcs, `pathData` has no circle.
 */
const ICONS = {
  ic_notification_household: [
    "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",
    "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
  ],
  ic_notification_watchlist: [
    "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
    "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z"
  ],
  ic_notification_todo: ["M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z", "m16 9-5.5 5.5L8 12"]
};

function vectorXml(paths) {
  const body = paths
    .map(
      (data) => `    <path
        android:fillColor="#00000000"
        android:pathData="${data}"
        android:strokeColor="#FFFFFFFF"
        android:strokeLineCap="round"
        android:strokeLineJoin="round"
        android:strokeWidth="2" />`
    )
    .join("\n");
  return `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
${body}
</vector>
`;
}

/** Writes the small icon drawables into `res/drawable`, the native project is generated and not kept in git. */
module.exports = function withNotificationIcons(config) {
  return withDangerousMod(config, [
    "android",
    (modConfig) => {
      const drawable = path.join(modConfig.modRequest.platformProjectRoot, "app/src/main/res/drawable");
      fs.mkdirSync(drawable, { recursive: true });
      for (const [name, paths] of Object.entries(ICONS)) {
        fs.writeFileSync(path.join(drawable, `${name}.xml`), vectorXml(paths));
      }
      return modConfig;
    }
  ]);
};
