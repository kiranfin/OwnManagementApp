import { View } from "react-native";
import { UniWeekDay, UniWeekMark, UniWeekMarkKind } from "../../utils/uniWeek";
import { Text } from "../ui/Text";
import { ColorLook, useColorLook } from "../ui/useColorLook";

const KIND_WORD: Record<UniWeekMarkKind, string> = { deadline: "Abgabe", exam: "Prüfung", lecture: "Termin" };

/** A date is filled in the course color, a submission is a dashed warning outline, an exam is dark. */
function markLook(mark: UniWeekMark, colorLook: ReturnType<typeof useColorLook>): ColorLook {
  if (mark.kind === "deadline") return { box: "border-[1.5px] border-dashed border-warning-text", text: "text-warning-text" };
  if (mark.kind === "exam") return { box: "bg-ink", text: "text-paper" };

  return colorLook(mark.color);
}

function Mark({ mark }: { mark: UniWeekMark }) {
  const look = markLook(mark, useColorLook());

  return (
    <View className={`h-[22px] w-full items-center justify-center rounded-xs ${look.box}`} style={look.boxStyle}>
      <Text className={look.text} style={look.textStyle} numberOfLines={1} variant="caption">
        {mark.abbreviation}
      </Text>
    </View>
  );
}

const dayLabel = (day: UniWeekDay) =>
  `${day.weekday} ${day.dayNumber}${day.today ? ", heute" : ""}: ${day.marks.map((mark) => `${mark.abbreviation} ${KIND_WORD[mark.kind]}`).join(", ") || "nichts"}`;

/**
 * Monday to Sunday as seven columns of the same height: weekday, date (today filled in the accent) and up to three
 * chips. Days before today are faded. Sits on a surface inset, so a course in the widget's own color stays visible.
 */
export function UniWeekStrip({ days }: { days: UniWeekDay[] }) {
  return (
    <View className="flex-row gap-1 rounded-md bg-surface px-2 py-2.5">
      {days.map((day) => (
        <View accessibilityLabel={dayLabel(day)} accessible className={`h-[126px] flex-1 items-center gap-1 ${day.past ? "opacity-45" : ""}`} key={day.key}>
          <Text tone="muted" variant="caption">
            {day.weekday}
          </Text>
          <View className={`size-7 items-center justify-center rounded-full ${day.today ? "bg-accent" : ""}`}>
            <Text className={day.today ? "text-on-accent" : undefined} tabular variant="labelS">
              {day.dayNumber}
            </Text>
          </View>
          {day.marks.map((mark) => (
            <Mark key={mark.key} mark={mark} />
          ))}
        </View>
      ))}
    </View>
  );
}

function Swatch({ className, label, textClassName }: { className: string; label: string; textClassName: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={`h-2.5 w-3.5 rounded-[3px] ${className}`} />
      <Text className={textClassName} variant="caption">
        {label}
      </Text>
    </View>
  );
}

/** What the three chip looks mean, under the week, in the text color of the widget. */
export function UniWeekLegend({ textClassName }: { textClassName: string }) {
  return (
    <View accessibilityElementsHidden className="flex-row gap-3.5" importantForAccessibility="no-hide-descendants">
      <Swatch className="bg-tag-blue" label="Termin" textClassName={textClassName} />
      <Swatch className="border-[1.5px] border-dashed border-warning-text" label="Abgabe" textClassName={textClassName} />
      <Swatch className="bg-ink" label="Prüfung" textClassName={textClassName} />
    </View>
  );
}
