import { HexColor, TextWidget } from "react-native-android-widget";
import { fonts } from "../../theme/fonts";

export type LabelWeight = 400 | 500 | 600 | 700;

const FAMILY: Record<LabelWeight, string> = { 400: fonts.regular, 500: fonts.medium, 600: fonts.semibold, 700: fonts.bold };

type LabelProps = {
  align?: "center" | "left" | "right";
  color: HexColor;
  /** Line height in dp, as in the canvas. */
  lineHeight?: number;
  /** Lines before the text is cut off with an ellipsis. */
  lines?: number;
  size: number;
  text: string;
  weight?: LabelWeight;
};

/** Text in Figtree. Cut off after `lines` lines, because widgets have no room to grow. */
export function Label({ align, color, lineHeight, lines = 1, size, text, weight = 400 }: LabelProps) {
  return (
    <TextWidget
      allowFontScaling={false}
      maxLines={lines}
      text={text}
      truncate="END"
      style={{ color, fontFamily: FAMILY[weight], fontSize: size, lineHeight, textAlign: align }}
    />
  );
}
