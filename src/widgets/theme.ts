import type { HexColor } from "react-native-android-widget";
import { AccentChoice } from "../theme/accent";
import type { ThemeMode } from "../theme/palette";
import { resolveTokens } from "../theme/resolveTokens";

/** The color names of the widget canvas. Each one comes from a token of the app, so widgets follow the chosen theme. */
export type WidgetColors = {
  acc: HexColor;
  accSoft: HexColor;
  accT: HexColor;
  amber: HexColor;
  amberT: HexColor;
  bad: HexColor;
  blue: HexColor;
  blueT: HexColor;
  faint: HexColor;
  green: HexColor;
  greenT: HexColor;
  ink: HexColor;
  line: HexColor;
  muted: HexColor;
  night: HexColor;
  nightT: HexColor;
  ok: HexColor;
  onAcc: HexColor;
  plum: HexColor;
  plumT: HexColor;
  red: HexColor;
  redT: HexColor;
  sat: HexColor;
  soft: HexColor;
  stone: HexColor;
  stoneT: HexColor;
  strong: HexColor;
  sun: HexColor;
  sunken: HexColor;
  surface: HexColor;
  teal: HexColor;
  tealT: HexColor;
  warn: HexColor;
};

/** Radius of the widget card, `rounded-lg` in the app. */
export const WIDGET_RADIUS = 24;

/** Token values are plain "#RRGGBB" strings, the widget library wants them typed as hex colors. */
function hex(value: string) {
  return value as HexColor;
}

/** Maps the app tokens of a theme mode and accent to the canvas color names. */
export function widgetColors(mode: ThemeMode, accent: AccentChoice): WidgetColors {
  const tokens = resolveTokens(mode, accent);
  return {
    acc: hex(tokens.accent),
    accSoft: hex(tokens.accentSoft),
    accT: hex(tokens.accentText),
    amber: hex(tokens.tagAmber),
    amberT: hex(tokens.tagAmberText),
    bad: hex(tokens.dangerText),
    blue: hex(tokens.tagBlue),
    blueT: hex(tokens.tagBlueText),
    faint: hex(tokens.inkFaint),
    green: hex(tokens.tagGreen),
    greenT: hex(tokens.tagGreenText),
    ink: hex(tokens.ink),
    line: hex(tokens.line),
    muted: hex(tokens.inkMuted),
    night: hex(tokens.tagNight),
    nightT: hex(tokens.tagNightText),
    ok: hex(tokens.successText),
    onAcc: hex(tokens.onAccent),
    plum: hex(tokens.tagPlum),
    plumT: hex(tokens.tagPlumText),
    red: hex(tokens.tagRed),
    redT: hex(tokens.tagRedText),
    sat: hex(tokens.saturday),
    soft: hex(tokens.inkSoft),
    stone: hex(tokens.tagStone),
    stoneT: hex(tokens.tagStoneText),
    strong: hex(tokens.lineStrong),
    sun: hex(tokens.sunday),
    sunken: hex(tokens.surfaceSunken),
    surface: hex(tokens.surface),
    teal: hex(tokens.tagTeal),
    tealT: hex(tokens.tagTealText),
    warn: hex(tokens.warningText)
  };
}
