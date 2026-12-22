import { Pressable, View, ViewStyle } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { weekSpokenLabel } from "../../utils/lectureLabels";
import { isoWeek, LectureEntry, LectureWeek } from "../../utils/lectures";
import { Text } from "../ui/Text";
import { useCourseTones } from "./useCourseTones";

/** Every lecture is one square. The states also differ in fill and outline, never only in color. */
function useSquareStyle(): (entry: LectureEntry) => ViewStyle {
  const tokens = useTokens();
  const tones = useCourseTones();

  return ({ state, subject }) => {
    const course = subject.course ? tones(subject.course.color) : { ink: tokens.inkSoft, soft: tokens.line };

    if (state === "upcoming") return { borderColor: tokens.line };
    if (state === "missing") return { borderColor: course.ink, borderStyle: "dashed" };
    const fill = state === "read" ? course.soft : course.ink;
    return { backgroundColor: fill, borderColor: fill };
  };
}

type LectureSemesterStripProps = { onPick: (weekStart: number) => void; weeks: LectureWeek[] };

/** The semester so far, a column per week. The current week carries the accent, a tap opens a week in the list. */
export function LectureSemesterStrip({ onPick, weeks }: LectureSemesterStripProps) {
  const squareStyle = useSquareStyle();

  return (
    <View className="flex-row items-end">
      {weeks.map((week) => (
        <Pressable
          accessibilityLabel={weekSpokenLabel(week)}
          accessibilityRole="button"
          className="min-h-[104px] min-w-0 flex-1 items-center justify-end gap-1.5 active:opacity-70"
          key={week.start.getTime()}
          onPress={() => onPick(week.start.getTime())}
        >
          <View className="w-full flex-col-reverse items-center gap-[3px]">
            {week.entries.map((entry) => (
              <View className="aspect-square w-4 max-w-[82%] rounded-[5px] border-[1.5px]" key={entry.key} style={squareStyle(entry)} />
            ))}
          </View>
          <View className={`h-6 w-full max-w-6 items-center justify-center rounded-full ${week.isCurrent ? "bg-accent" : ""}`}>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} tabular tone={week.isCurrent ? "onAccent" : "muted"} variant="caption">
              {isoWeek(week.start)}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

function LegendEntry({ label, squareClassName }: { label: string; squareClassName: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={`size-3 rounded-[4px] ${squareClassName}`} />
      <Text tone="muted" variant="caption">
        {label}
      </Text>
    </View>
  );
}

export function LectureLegend() {
  return (
    <View accessibilityElementsHidden className="flex-row flex-wrap gap-x-3.5 gap-y-1 px-1" importantForAccessibility="no-hide-descendants">
      <LegendEntry label="offen" squareClassName="bg-ink-soft" />
      <LegendEntry label="gelesen" squareClassName="bg-line" />
      <LegendEntry label="noch nicht in Study" squareClassName="border-[1.5px] border-dashed border-ink-soft" />
    </View>
  );
}
