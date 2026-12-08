import { FlexWidget, HexColor } from "react-native-android-widget";
import { WEEKDAY_LABELS } from "../../utils/calendarGrid";
import { CHIP_GAP, CHIP_HEIGHT, ChipTone, DAY_NUMBER_HEIGHT, DayCell } from "../models/todos";
import { WidgetColors } from "../theme";
import { Label } from "./Label";
import { Column, Gap, Row } from "./blocks";

function chipColors(tone: ChipTone, colors: WidgetColors): { background: HexColor; text: HexColor } {
  if (tone === "amber") return { background: colors.amber, text: colors.amberT };
  if (tone === "green") return { background: colors.green, text: colors.greenT };
  if (tone === "stone") return { background: colors.stone, text: colors.stoneT };
  return { background: colors.accSoft, text: colors.accT };
}

function numberColor(cell: DayCell, colors: WidgetColors) {
  if (cell.weekend === "sat") return colors.sat;
  if (cell.weekend === "sun") return colors.sun;
  return colors.ink;
}

/** Monday to Sunday labels above the weeks, Saturday and Sunday in their own colors. */
function WeekdayLabels({ colors }: { colors: WidgetColors }) {
  return (
    <Row style={{ height: 16 }}>
      {WEEKDAY_LABELS.map((label, index) => (
        <FlexWidget key={label} style={{ alignItems: "center", flex: 1 }}>
          <Label align="center" color={index === 5 ? colors.sat : index === 6 ? colors.sun : colors.muted} lineHeight={16} size={12} text={label} weight={600} />
        </FlexWidget>
      ))}
    </Row>
  );
}

function DayNumber({ cell, colors }: { cell: DayCell; colors: WidgetColors }) {
  if (cell.isToday) {
    return (
      <FlexWidget style={{ alignItems: "center", backgroundColor: colors.acc, borderRadius: 11, height: DAY_NUMBER_HEIGHT, justifyContent: "center", width: DAY_NUMBER_HEIGHT }}>
        <Label align="center" color={colors.onAcc} lineHeight={DAY_NUMBER_HEIGHT} size={12} text={String(cell.number)} weight={700} />
      </FlexWidget>
    );
  }
  return <Label align="center" color={cell.isPast ? colors.faint : numberColor(cell, colors)} lineHeight={DAY_NUMBER_HEIGHT} size={12} text={String(cell.number)} weight={600} />;
}

function DayColumn({ cell, colors, first }: { cell: DayCell; colors: WidgetColors; first: boolean }) {
  return (
    <FlexWidget
      style={{
        alignItems: "center",
        borderLeftColor: colors.line,
        borderLeftWidth: first ? 0 : 1,
        flex: 1,
        flexDirection: "column",
        height: "match_parent",
        paddingHorizontal: 2,
        paddingVertical: 4
      }}
    >
      <DayNumber cell={cell} colors={colors} />
      {cell.chips.map((chip) => {
        const tone = chipColors(chip.tone, colors);
        return (
          <FlexWidget key={chip.id} style={{ backgroundColor: tone.background, borderRadius: 4, height: CHIP_HEIGHT, marginTop: CHIP_GAP, paddingHorizontal: 3, width: "match_parent" }}>
            <Label color={tone.text} lineHeight={CHIP_HEIGHT} size={11} text={chip.title} />
          </FlexWidget>
        );
      })}
    </FlexWidget>
  );
}

/** One week as seven day columns of a fixed height. Entries that do not fit were already cut off by the model. */
function WeekRow({ colors, height, week }: { colors: WidgetColors; height: number; week: DayCell[] }) {
  return (
    <Row style={{ alignItems: "flex-start", borderTopColor: colors.line, borderTopWidth: 1, height }}>
      {week.map((cell, index) => (
        <DayColumn cell={cell} colors={colors} first={index === 0} key={cell.date.getTime()} />
      ))}
    </Row>
  );
}

/** Weekday labels and the week rows below each other, 4dp apart like in the canvas. */
export function TodoWeeks({ colors, rowHeight, weeks }: { colors: WidgetColors; rowHeight: number; weeks: DayCell[][] }) {
  return (
    <Column style={{ width: "match_parent" }}>
      <WeekdayLabels colors={colors} />
      {weeks.map((week) => (
        <Column key={week[0].date.getTime()} style={{ width: "match_parent" }}>
          <Gap height={4} />
          <WeekRow colors={colors} height={rowHeight} week={week} />
        </Column>
      ))}
    </Column>
  );
}
