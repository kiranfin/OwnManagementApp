import { Pressable, View } from "react-native";
import { UniCourse, UniEvent } from "../../types";
import { dayDiff, formatClock, formatDayLabel } from "../../utils/todoDates";
import { coursesWithoutExam, upcomingExams } from "../../utils/uniCourses";
import { Button } from "../ui/Button";
import { AlertCircle, Plus } from "../ui/icons";
import { ListGroup } from "../ui/ListGroup";
import { NoticePanel } from "../ui/NoticePanel";
import { Text } from "../ui/Text";
import { UniCourseTile } from "./UniCourseTile";
import { UniExamCandidate } from "./UniExamCandidate";
import { UniExamHero } from "./UniExamHero";

type UniExamListProps = {
  candidates: UniEvent[];
  courses: UniCourse[];
  now: Date;
  /** Opens the sheet for a new exam. */
  onAdd: () => void;
  onDismiss: (event: UniEvent) => void;
  /** Opens the exam of a course to edit it. */
  onOpenExam: (course: UniCourse) => void;
  onPromote: (event: UniEvent) => void;
};

/** The Prüfungen tab: the next exam as a hero, all exams, the ILIAS dates that may be exams, and courses without one. */
export function UniExamList({ candidates, courses, now, onAdd, onDismiss, onOpenExam, onPromote }: UniExamListProps) {
  const exams = upcomingExams(courses, now);
  const without = coursesWithoutExam(courses);

  return (
    <View className="gap-3">
      {exams.length ? <UniExamHero course={exams[0]} now={now} /> : null}
      {exams.length === 0 && candidates.length === 0 && without.length === 0 ? (
        <Text className="px-1" tone="muted" variant="bodyS">
          Keine Prüfung angemeldet. Sobald du dich in C@MPUS anmeldest, erscheint sie hier.
        </Text>
      ) : null}
      {exams.length ? (
        <ListGroup>
          {exams.map((course) => (
            <Pressable accessibilityLabel={`Prüfung ${course.title} bearbeiten`} accessibilityRole="button" className="min-h-14 flex-row items-center gap-3 px-4 py-3 active:opacity-70" key={course.id} onPress={() => onOpenExam(course)}>
              <UniCourseTile abbreviation={course.abbreviation} color={course.color} />
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} variant="h6">
                  {course.title}
                </Text>
                <Text numberOfLines={1} tabular tone="muted" variant="bodyS">
                  {`${formatDayLabel(course.exam.startAt)}, ${formatClock(course.exam.startAt)}`}
                </Text>
                {course.exam.location ? (
                  <Text numberOfLines={1} tone="muted" variant="bodyS">
                    {course.exam.location}
                  </Text>
                ) : null}
              </View>
              <View className="items-end">
                <Text tabular variant="h4">
                  {dayDiff(course.exam.startAt, now)}
                </Text>
                <Text tone="muted" variant="caption">
                  Tage
                </Text>
              </View>
            </Pressable>
          ))}
        </ListGroup>
      ) : null}
      <Button block icon={Plus} onPress={onAdd} variant="secondary">
        Prüfung hinzufügen
      </Button>
      {candidates.map((event) => (
        <UniExamCandidate event={event} key={event.id} onDismiss={onDismiss} onPromote={onPromote} />
      ))}
      {without.map((course) => (
        <NoticePanel icon={AlertCircle} key={course.id} message="Für dieses Fach ist in C@MPUS keine Prüfung angemeldet. Sobald du dich anmeldest, erscheint sie hier." title={`${course.title} ohne Prüfung`} />
      ))}
    </View>
  );
}
