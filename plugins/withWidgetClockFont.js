const { withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

/** Font resource name of the live widget clock, in `res/font`. */
const FONT_NAME = "widget_clock_font";

/**
 * The live clock of the homescreen widgets is a TextClock the launcher draws, so it cannot load a font from assets like
 * the rest of the widget. This copies the font into `res/font` and overrides the clock layout of
 * react-native-android-widget (see `patches/`) with one that uses it. App resources win over library resources.
 */
module.exports = function withWidgetClockFont(config, { font }) {
  return withDangerousMod(config, [
    "android",
    (modConfig) => {
      const res = path.join(modConfig.modRequest.platformProjectRoot, "app/src/main/res");
      fs.mkdirSync(path.join(res, "font"), { recursive: true });
      fs.copyFileSync(path.resolve(modConfig.modRequest.projectRoot, font), path.join(res, "font", `${FONT_NAME}${path.extname(font)}`));

      fs.mkdirSync(path.join(res, "layout"), { recursive: true });
      fs.writeFileSync(
        path.join(res, "layout", "rn_widget_clock.xml"),
        `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/rn_widget_clock_positioner"
    android:layout_width="match_parent"
    android:layout_height="match_parent">

    <TextClock
        android:id="@+id/rn_widget_clock"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:fontFamily="@font/${FONT_NAME}"
        android:gravity="center_vertical"
        android:includeFontPadding="false"
        android:maxLines="1" />
</FrameLayout>
`
      );
      return modConfig;
    }
  ]);
};
