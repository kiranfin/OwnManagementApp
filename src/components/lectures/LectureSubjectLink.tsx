import { Pressable, View } from "react-native";
import { useLectureDates } from "../../hooks/useLectures";
import { useTokens } from "../../theme/useTokens";
import { LectureCourse, LectureSubject, StudyMode } from "../../types";
import { Chip, ChipRow } from "../ui/Chip";
import { ChevronDown, ChevronRight, ChevronUp } from "../ui/icons";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { UniCourseTile } from "../uni/UniCourseTile";

const MODES: { label: string; value: StudyMode }[] = [
  { label: "Nach Terminen", value: "DATES" },
  { label: "Ohne Woche", value: "UNDATED" }
];

function summary({ course, mode, needsLink, slots, undated }: LectureSubject) {
  const count = undated.length + slots.filter((slot) => slot.lecture).length;
  const lectures = count === 1 ? "1 Vorlesung" : `${count} Vorlesungen`;
  if (needsLink) return `${lectures}, noch nicht verknüpft`;
  if (!course) return `${lectures}, ohne Fach`;
  return `${lectures}, ${mode === "DATES" ? "nach Terminen" : "ohne Woche"}`;
}

/** The dashed "?" of a subject nobody linked yet. */
function UnknownTile() {
  return (
    <View accessibilityElementsHidden className="size-10 items-center justify-center rounded-sm border-[1.5px] border-dashed border-line-strong" importantForAccessibility="no-hide-descendants">
      <Text tone="muted" variant="labelS">
        ?
      </Text>
    </View>
  );
}

/** How a linked subject is listed. Without lecture dates there is nothing to choose. */
function Listing({ onDates, onMode, subject }: { onDates: () => void; onMode: (mode: StudyMode) => void; subject: LectureSubject }) {
  const tokens = useTokens();
  const dates = useLectureDates(subject.id);

  if (dates.data?.length === 0) {
    return (
      <Text tone="muted" variant="bodyS">
        Für dieses Fach gibt es in C@MPUS keine Vorlesungstermine.
      </Text>
    );
  }

  return (
    <>
      <Text tone="muted" variant="labelS">
        Einordnen
      </Text>
      <Segmented onChange={onMode} options={MODES} value={subject.mode} />
      {subject.mode === "DATES" ? (
        <Pressable accessibilityRole="button" className="min-h-12 flex-row items-center justify-between active:opacity-70" onPress={onDates}>
          <Text tone="accent" variant="labelS">
            Termine prüfen
          </Text>
          <ChevronRight color={tokens.accentText} size={18} />
        </Pressable>
      ) : null}
    </>
  );
}

type LectureSubjectLinkProps = {
  courses: LectureCourse[];
  expanded: boolean;
  onCourse: (courseId: string | null) => void;
  onDates: () => void;
  onMode: (mode: StudyMode) => void;
  onToggle: () => void;
  subject: LectureSubject;
};

/** One subject of Study: which course of Uni it belongs to and how its lectures are listed. */
export function LectureSubjectLink({ courses, expanded, onCourse, onDates, onMode, onToggle, subject }: LectureSubjectLinkProps) {
  const tokens = useTokens();
  const { course, needsLink, title } = subject;
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        className="min-h-16 flex-row items-center gap-3 py-2.5 pl-4 pr-3 active:opacity-70"
        onPress={onToggle}
      >
        {course ? <UniCourseTile abbreviation={course.abbreviation} color={course.color} /> : <UnknownTile />}
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} variant="h6">
            {title}
          </Text>
          <Text numberOfLines={1} tone="muted" variant="bodyS">
            {summary(subject)}
          </Text>
        </View>
        <Chevron color={tokens.lineStrong} size={20} />
      </Pressable>
      {expanded ? (
        <View className="gap-2.5 px-4 pb-4 pt-1">
          <Text tone="muted" variant="labelS">
            Fach in Uni
          </Text>
          <ChipRow>
            {courses.map((entry) => (
              <Chip active={course?.id === entry.id} key={entry.id} label={entry.abbreviation} onPress={() => onCourse(entry.id)} />
            ))}
            <Chip active={!course && !needsLink} label="Kein Fach" onPress={() => onCourse(null)} />
          </ChipRow>
          {course ? <Listing onDates={onDates} onMode={onMode} subject={subject} /> : null}
        </View>
      ) : null}
    </View>
  );
}
