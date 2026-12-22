import { View } from "react-native";
import { useLectures } from "../../hooks/useLectures";
import { useLecturesSync } from "../../hooks/useLecturesSync";
import { useTokens } from "../../theme/useTokens";
import { durationLabel, entryTitle, readHint } from "../../utils/lectureLabels";
import { continueEntry, datedEntries, LectureEntry, LectureTotals, lectureTotals, lectureWeeks } from "../../utils/lectures";
import { TodayWidget, TodayWidgetHeader, TodayWidgetLink, todayWidgetText } from "../today/TodayWidget";
import { BookOpen, ExternalLink } from "../ui/icons";
import { PRESS_SCALE, PressableScale } from "../ui/PressableScale";
import { Text } from "../ui/Text";
import { UniCourseTile } from "../uni/UniCourseTile";
import { LectureSemesterStrip } from "./LectureSemesterStrip";
import { openEntry } from "./openEntry";

const TONE = "teal";

function summaryLabel({ minutes, open }: LectureTotals) {
  if (open === 0) return "Alles gelesen";
  return minutes > 0 ? `${open} offen, ${durationLabel(minutes)}` : `${open} offen`;
}

/** The lecture to read next, a tap opens it in KiranfinStudy. */
function NextRow({ entry }: { entry: LectureEntry }) {
  const tokens = useTokens();
  const { course, title } = entry.subject;
  const { lecture } = entry.slot;
  if (!lecture) return null;

  return (
    <PressableScale
      accessibilityLabel={`${course?.abbreviation ?? title} ${lecture.number}, ${entryTitle(entry)}, ${readHint(lecture)}`}
      accessibilityRole="button"
      className="min-h-[60px] flex-row items-center gap-3 rounded-md bg-surface px-3 py-2.5"
      onPress={() => openEntry(entry)}
      pressedScale={PRESS_SCALE.row}
    >
      <UniCourseTile abbreviation={course?.abbreviation ?? title.slice(0, 3)} color={course?.color ?? "STONE"} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="h6">
          {entryTitle(entry)}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {readHint(lecture)}
        </Text>
      </View>
      <ExternalLink color={tokens.lineStrong} size={18} />
    </PressableScale>
  );
}

/**
 * Vorlesungen on Heute (board "HeuteBreit"): how much is open, the semester strip and the lecture to continue with.
 * Shows nothing without a connection, a reading state or a lecture date up to this week.
 */
export function TodayLecturesWidget({ onOpen }: { onOpen: () => void }) {
  const view = useLectures().data;
  useLecturesSync(Boolean(view?.connection));

  if (!view?.connection?.hasProgress) return null;

  const now = new Date();
  const entries = datedEntries(view.subjects, now);
  const weeks = lectureWeeks(entries, now);
  if (weeks.length === 0) return null;

  const next = continueEntry(entries);
  const summary = (
    <View className="flex-row items-center gap-3">
      <Text className={todayWidgetText[TONE]} tabular variant="caption">
        {summaryLabel(lectureTotals(entries, now))}
      </Text>
      <TodayWidgetLink label="Alle" onPress={onOpen} tone={TONE} />
    </View>
  );

  return (
    <TodayWidget tone={TONE}>
      <TodayWidgetHeader icon={BookOpen} right={summary} title="Vorlesungen" tone={TONE} />
      <View className="rounded-md bg-surface px-2.5 pb-2.5 pt-3">
        <LectureSemesterStrip weeks={weeks} />
      </View>
      {next ? <NextRow entry={next} /> : null}
    </TodayWidget>
  );
}
