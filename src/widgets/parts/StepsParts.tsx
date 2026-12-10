import { FlexWidget, HexColor, SvgWidget } from "react-native-android-widget";
import type { StepsWidgetDay } from "../models/steps";
import { Column, Gap, Row } from "./blocks";
import { Label } from "./Label";

const FULL = 100;
const MIN_BAR = 3;
/** Headroom above the goal, so a bar that just reaches it does not touch the top. */
const GOAL_HEADROOM = 1.1;

/** The steps ring as an SVG string (widgets cannot draw React Native SVG): track, then the share from the top. */
export function StepsRing({ color, percent, size, stroke, track }: { color: HexColor; percent: number; size: number; stroke: number; track: HexColor }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.min(FULL, Math.max(0, percent)) / FULL) * circumference;
  const center = size / 2;
  const arc =
    filled > 0
      ? `<circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${filled} ${circumference}" transform="rotate(-90 ${center} ${center})"/>`
      : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${track}" stroke-width="${stroke}"/>${arc}</svg>`;
  return <SvgWidget svg={svg} style={{ height: size, width: size }} />;
}

type WeekBarsProps = {
  days: StepsWidgetDay[];
  goal: number;
  height: number;
  /** Day labels: one letter in small widgets, "Mo" in the big one. */
  labels: "letter" | "short";
  labelColor: HexColor;
  currentColor: HexColor;
  reachedColor: HexColor;
  restColor: HexColor;
};

/** Seven bars of steps, dark where the goal was reached, light below it. */
export function WeekBars({ currentColor, days, goal, height, labelColor, labels, reachedColor, restColor }: WeekBarsProps) {
  const max = Math.max(goal * GOAL_HEADROOM, ...days.map((day) => day.steps), 1);
  return (
    <Row style={{ alignItems: "flex-end", width: "match_parent" }}>
      {days.map((day, index) => (
        <Row key={day.short + index} style={{ alignItems: "flex-end", flex: 1, flexDirection: "row" }}>
          {index > 0 ? <Gap width={6} /> : null}
          <Column style={{ alignItems: "center", flex: 1 }}>
            <FlexWidget style={{ height: Math.round(height - Math.max(MIN_BAR, (day.steps / max) * height)), width: 1 }} />
            <FlexWidget
              style={{ backgroundColor: day.reached ? reachedColor : restColor, borderRadius: 4, height: Math.round(Math.max(MIN_BAR, (day.steps / max) * height)), width: "match_parent" }}
            />
            <Gap height={4} />
            <Label align="center" color={day.current ? currentColor : labelColor} lineHeight={14} size={11} text={labels === "letter" ? day.letter : day.short} weight={600} />
          </Column>
        </Row>
      ))}
    </Row>
  );
}
