import { useState } from "react";
import { View } from "react-native";
import { continueLabel, durationLabel, weekRangeLabel, weekTitle } from "../../../utils/lectureLabels";
import { continueEntry, datedEntries, firstOpenWeek, lectureTotals, lectureWeeks, subjectPath, undatedSubjects } from "../../../utils/lectures";
import { openStudy } from "../../../hooks/useLecturesSync";
import { LectureSubject } from "../../../types";
import { Button } from "../../ui/Button";
import { ExternalLink } from "../../ui/icons";
import { Text } from "../../ui/Text";
import { LectureRow } from "../LectureRow";
import { LectureLegend, LectureSemesterStrip } from "../LectureSemesterStrip";
import { LectureUndatedList } from "../LectureUndatedList";
import { openEntry } from "../openEntry";

const COLUMNS = { alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 16 } as const;

/** The semester on top, below it the lectures of the picked week beside the subjects without weeks. */
export function DesktopWeeks({ now, subjects }: { now: Date; subjects: LectureSubject[] }) {
  const entries = datedEntries(subjects, now);
  const weeks = lectureWeeks(entries, now);
  const undated = undatedSubjects(subjects);
  // Null until a week was picked, so the default follows the data.
  const [picked, setPicked] = useState<number | null>(null);
  const first = firstOpenWeek(weeks);
  const week = weeks.find((item) => item.start.getTime() === picked) ?? weeks.find((item) => item.start.getTime() === first) ?? weeks[weeks.length - 1];
  const totals = lectureTotals(entries, now);
  const next = continueEntry(entries);
  const headline = totals.open === 0 ? "offen, alles gelesen" : totals.minutes > 0 ? `offen, ${durationLabel(totals.minutes)}` : "offen";

  return (
    <>
      {week ? (
        <View className="gap-4 rounded-lg bg-tag-teal p-5">
          <View className="flex-row flex-wrap items-center gap-3">
            <Text className="text-tag-teal-text" tabular variant="numeral">
              {totals.open}
            </Text>
            <View className="min-w-0 flex-1">
              <Text className="text-tag-teal-text" variant="h5">
                {headline}
              </Text>
              <Text className="text-tag-teal-text" variant="bodyS">
                {totals.open === 0 ? "Du bist auf dem aktuellen Stand" : `${totals.thisWeek} diese Woche, ${totals.earlier} aus Wochen davor`}
              </Text>
            </View>
            {next ? (
              <Button icon={ExternalLink} onPress={() => openEntry(next)} size="sm">
                {continueLabel(next)}
              </Button>
            ) : null}
          </View>
          <View className="gap-2.5 rounded-md bg-surface px-2.5 py-3">
            <LectureSemesterStrip onPick={setPicked} selected={week.start.getTime()} weeks={weeks} />
            <LectureLegend />
          </View>
        </View>
      ) : (
        <Text tone="muted" variant="bodyS">
          Die Vorlesungen dieses Semesters haben noch nicht angefangen.
        </Text>
      )}

      <div style={COLUMNS}>
        {week ? (
          <div style={{ flex: "3 1 440px", minWidth: 0 }}>
            <View className="gap-2">
              <Text accessibilityRole="header" variant="h6">
                {weekTitle(week)}{" "}
                <Text tone="muted" variant="bodyS">
                  {`${weekRangeLabel(week)}, ${week.openCount} von ${week.entries.length} offen`}
                </Text>
              </Text>
              {/* The rows bring their own top border, the box hides the one of the first. */}
              <View className="overflow-hidden rounded-md border border-line bg-surface">
                <View className="-mt-px">
                  {week.entries.map((entry) => (
                    <LectureRow entry={entry} key={entry.key} onPress={openEntry} />
                  ))}
                </View>
              </View>
            </View>
          </div>
        ) : null}
        {undated.length > 0 ? (
          <div style={{ flex: "2 1 280px", minWidth: 0 }}>
            <LectureUndatedList now={now} onOpen={({ subject }) => void openStudy(subjectPath(subject.remoteId))} subjects={undated} />
          </div>
        ) : null}
      </div>
    </>
  );
}
