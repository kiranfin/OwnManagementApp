import { FlexWidget, HexColor } from "react-native-android-widget";
import { UniCourseRef } from "../../types";
import { isHexColor } from "../../theme/userColor";
import { uniTone } from "../../utils/uni";
import { UniWeekDay, UniWeekMark } from "../../utils/uniWeek";
import { WidgetColors } from "../theme";
import { Column, Gap, Icon, Row } from "./blocks";
import { Label } from "./Label";
import { pillColors } from "./tones";

const CHIP_HEIGHT = 22;
const CHIP_GAP = 3;
const DOT = 6;
const MAX_CHIPS = 3;

/** Height of a day column with weekday, date and three chips, so all seven columns line up. */
export const CHIP_DAY_HEIGHT = 16 + 2 + 24 + CHIP_GAP + MAX_CHIPS * (CHIP_HEIGHT + CHIP_GAP);

/**
 * Colors of a mark. A date takes its course color, a submission is a warning outline (widgets cannot draw dashes),
 * an exam is dark.
 */
function markColors(colors: WidgetColors, mark: UniWeekMark): { background?: HexColor; border?: HexColor; dot: HexColor; text: HexColor } {
  if (mark.kind === "deadline") return { border: colors.warn, dot: colors.warn, text: colors.warn };
  if (mark.kind === "exam") return { background: colors.ink, dot: colors.ink, text: colors.surface };

  const pill = pillColors(colors, isHexColor(mark.color) ? mark.color : uniTone(mark.color));
  return { background: pill.background, dot: pill.color, text: pill.color };
}

function Chip({ colors, mark }: { colors: WidgetColors; mark: UniWeekMark }) {
  const paint = markColors(colors, mark);
  return (
    <FlexWidget
      style={{ alignItems: "center", backgroundColor: paint.background, borderColor: paint.border, borderRadius: 6, borderWidth: paint.border ? 2 : 0, height: CHIP_HEIGHT, justifyContent: "center", width: "match_parent" }}
    >
      <Label color={paint.text} lineHeight={14} size={10} text={mark.abbreviation} weight={700} />
    </FlexWidget>
  );
}

/** The date in a circle, filled in the accent on today. */
function DayCircle({ colors, day, ink, size, text }: { colors: WidgetColors; day: UniWeekDay; ink: HexColor; size: number; text: string }) {
  return (
    <FlexWidget style={{ alignItems: "center", backgroundColor: day.today ? colors.acc : undefined, borderRadius: size / 2, height: size, justifyContent: "center", width: size }}>
      <Label color={day.today ? colors.onAcc : ink} lineHeight={size - 6} size={size > 22 ? 13 : 11} text={text} weight={600} />
    </FlexWidget>
  );
}

const dayInk = (day: UniWeekDay, ink: HexColor, faint: HexColor) => (day.past ? faint : ink);

/** Seven columns with weekday, date and up to three chips, on a surface inset (the 4x2 and 4x4 layouts). */
export function ChipWeek({ colors, days }: { colors: WidgetColors; days: UniWeekDay[] }) {
  return (
    <Row style={{ alignItems: "flex-start" }}>
      {days.map((day) => (
        <Column key={day.key} style={{ alignItems: "center", flex: 1, height: CHIP_DAY_HEIGHT, paddingHorizontal: 2 }}>
          <Label color={dayInk(day, colors.muted, colors.faint)} lineHeight={16} size={11} text={day.weekday} weight={600} />
          <Gap height={2} />
          <DayCircle colors={colors} day={day} ink={dayInk(day, colors.ink, colors.faint)} size={24} text={day.dayNumber} />
          {day.marks.map((mark) => (
            <Column key={mark.key} style={{ width: "match_parent" }}>
              <Gap height={CHIP_GAP} />
              <Chip colors={colors} mark={mark} />
            </Column>
          ))}
        </Column>
      ))}
    </Row>
  );
}

function Dots({ colors, day }: { colors: WidgetColors; day: UniWeekDay }) {
  return (
    <Row style={{ height: DOT, justifyContent: "center" }}>
      {day.marks.map((mark, index) => (
        <FlexWidget key={mark.key} style={{ backgroundColor: markColors(colors, mark).dot, borderRadius: DOT / 2, height: DOT, marginLeft: index ? 2 : 0, width: DOT }} />
      ))}
    </Row>
  );
}

type DotWeekProps = {
  colors: WidgetColors;
  days: UniWeekDay[];
  /** Text color on the colored card, `faint` for days before today. */
  faint: HexColor;
  ink: HexColor;
  /** "date": weekday above the date, "letter": only the weekday in the circle (2x1). */
  label: "date" | "letter";
  size: number;
};

/** Seven columns with a dot per date, submission or exam, straight on the card (the small layouts). */
export function DotWeek({ colors, days, faint, ink, label, size }: DotWeekProps) {
  return (
    <Row style={{ alignItems: "flex-start" }}>
      {days.map((day) => (
        <Column key={day.key} style={{ alignItems: "center", flex: 1 }}>
          {label === "date" ? <Label color={dayInk(day, ink, faint)} lineHeight={14} size={11} text={day.weekday} weight={600} /> : null}
          {label === "date" ? <Gap height={2} /> : null}
          <DayCircle colors={colors} day={day} ink={dayInk(day, ink, faint)} size={size} text={label === "date" ? day.dayNumber : day.weekday} />
          <Gap height={4} />
          <Dots colors={colors} day={day} />
        </Column>
      ))}
    </Row>
  );
}

/** A course tile, or the flag of submissions due today when there is no single course. */
export function CourseTile({ colors, course, size }: { colors: WidgetColors; course: UniCourseRef | null; size: number }) {
  const pill = course ? pillColors(colors, isHexColor(course.color) ? course.color : uniTone(course.color)) : { background: colors.amber, color: colors.amberT };
  return (
    <FlexWidget style={{ alignItems: "center", backgroundColor: pill.background, borderRadius: Math.round(size * 0.3), height: size, justifyContent: "center", width: size }}>
      {course ? <Label color={pill.color} lineHeight={14} size={10} text={course.abbreviation} weight={700} /> : <Icon color={pill.color} icon="flag" size={size / 2} />}
    </FlexWidget>
  );
}
