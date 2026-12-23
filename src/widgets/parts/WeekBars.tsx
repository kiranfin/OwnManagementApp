import { FlexWidget, HexColor } from "react-native-android-widget";
import { Column, Gap, Row } from "./blocks";
import { Label } from "./Label";

const MIN_BAR = 3;
/** Headroom above the goal, so a bar that just reaches it does not touch the top. */
const GOAL_HEADROOM = 1.1;

/** One day of the week bars: `value` is steps or minutes of sleep, `reached` draws the dark bar. */
export type WeekBarDay = { current: boolean; letter: string; reached: boolean; short: string; value: number };

type WeekBarsProps = {
  days: WeekBarDay[];
  goal: number;
  height: number;
  /** Day labels: one letter in small widgets, "Mo" in the big one. */
  labels: "letter" | "short";
  labelColor: HexColor;
  currentColor: HexColor;
  reachedColor: HexColor;
  restColor: HexColor;
};

/** Seven bars, dark where the goal was reached, light below it. */
export function WeekBars({ currentColor, days, goal, height, labelColor, labels, reachedColor, restColor }: WeekBarsProps) {
  const max = Math.max(goal * GOAL_HEADROOM, ...days.map((day) => day.value), 1);
  return (
    <Row style={{ alignItems: "flex-end", width: "match_parent" }}>
      {days.map((day, index) => (
        <Row key={day.short + index} style={{ alignItems: "flex-end", flex: 1, flexDirection: "row" }}>
          {index > 0 ? <Gap width={6} /> : null}
          <Column style={{ alignItems: "center", flex: 1 }}>
            <FlexWidget style={{ height: Math.round(height - Math.max(MIN_BAR, (day.value / max) * height)), width: 1 }} />
            <FlexWidget
              style={{ backgroundColor: day.reached ? reachedColor : restColor, borderRadius: 4, height: Math.round(Math.max(MIN_BAR, (day.value / max) * height)), width: "match_parent" }}
            />
            <Gap height={4} />
            <Label align="center" color={day.current ? currentColor : labelColor} lineHeight={14} size={11} text={labels === "letter" ? day.letter : day.short} weight={600} />
          </Column>
        </Row>
      ))}
    </Row>
  );
}
