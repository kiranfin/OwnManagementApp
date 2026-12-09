import { HexColor, TextWidget } from "react-native-android-widget";
import type { TextWidgetProps } from "react-native-android-widget";
import { fonts } from "../../theme/fonts";

/** Time pattern of the live clock, in `java.text.SimpleDateFormat` letters as TextClock reads them. */
const CLOCK_FORMAT = "HH:mm";

type ClockWidgetProps = TextWidgetProps & { format: string };

/**
 * Native node of the patched react-native-android-widget (see `patches/`). It is measured like a TextWidget, then the
 * library leaves it out of the drawn image and lays a TextClock over its place, which the launcher keeps current.
 */
function ClockWidget(_: ClockWidgetProps): null {
  return null;
}
ClockWidget.__name__ = "ClockWidget";
ClockWidget.convertProps = (props: ClockWidgetProps) => ({ ...TextWidget.convertProps(props), format: props.format });

type ClockProps = {
  align?: "center" | "left" | "right";
  color: HexColor;
  /** Line height in dp, as in the canvas. */
  lineHeight?: number;
  /** Time of the drawing: sizes the clock and shows in the dev preview, the home screen shows the live time. */
  now: Date;
  size: number;
};

/**
 * The current time in Figtree Bold, exact to the minute although widgets only redraw every half hour. Always bold,
 * because the launcher draws it with the one font `plugins/withWidgetClockFont.js` puts into the app resources.
 */
export function Clock({ align, color, lineHeight, now, size }: ClockProps) {
  return (
    <ClockWidget
      allowFontScaling={false}
      format={CLOCK_FORMAT}
      maxLines={1}
      text={formatWidgetClock(now)}
      style={{ color, fontFamily: fonts.bold, fontSize: size, lineHeight, textAlign: align }}
    />
  );
}

/** "08:05": the same text the live clock shows for this time. */
function formatWidgetClock(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
