import { View } from "react-native";
import { continueLabel, durationLabel } from "../../utils/lectureLabels";
import { LectureEntry, LectureTotals, LectureWeek } from "../../utils/lectures";
import { Button } from "../ui/Button";
import { ExternalLink } from "../ui/icons";
import { Text } from "../ui/Text";
import { LectureLegend, LectureSemesterStrip } from "./LectureSemesterStrip";

type LectureHeroProps = {
  next: LectureEntry | undefined;
  onContinue: (entry: LectureEntry) => void;
  onPickWeek: (weekStart: number) => void;
  totals: LectureTotals;
  weeks: LectureWeek[];
};

/** The open lectures as one number, the semester below it and the way back into reading. */
export function LectureHero({ next, onContinue, onPickWeek, totals, weeks }: LectureHeroProps) {
  const headline = totals.open === 0 ? "offen, alles gelesen" : totals.minutes > 0 ? `offen, ${durationLabel(totals.minutes)}` : "offen";
  const subline = totals.open === 0 ? "Du bist auf dem aktuellen Stand" : `${totals.thisWeek} diese Woche, ${totals.earlier} aus Wochen davor`;

  return (
    <View className="gap-4 rounded-lg bg-tag-teal p-5">
      <View accessible className="flex-row items-end gap-3">
        <Text className="text-tag-teal-text" maxFontSizeMultiplier={1.3} tabular variant="numeral">
          {totals.open}
        </Text>
        <View className="min-w-0 flex-1 pb-0.5">
          <Text className="text-tag-teal-text" variant="h5">
            {headline}
          </Text>
          <Text className="text-tag-teal-text" variant="bodyS">
            {subline}
          </Text>
        </View>
      </View>

      <View className="gap-2.5 rounded-md bg-surface px-2.5 py-3">
        <LectureSemesterStrip onPick={onPickWeek} weeks={weeks} />
        <LectureLegend />
      </View>

      {next ? (
        <Button block icon={ExternalLink} onPress={() => onContinue(next)}>
          {continueLabel(next)}
        </Button>
      ) : null}
    </View>
  );
}
