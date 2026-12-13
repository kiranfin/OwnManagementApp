import { useState } from "react";
import { View } from "react-native";
import { UpdateUniCourseInput } from "../../api/uni.api";
import { Screen } from "../../components/layout/Screen";
import { UniCourseDeadlines } from "../../components/uni/UniCourseDeadlines";
import { UniCourseForm } from "../../components/uni/UniCourseForm";
import { UniCourseIlias } from "../../components/uni/UniCourseIlias";
import { UniCourseTile } from "../../components/uni/UniCourseTile";
import { UniCreateDeadline } from "../../components/uni/UniCreateDeadline";
import { UniSlotList } from "../../components/uni/UniSlotList";
import { Button } from "../../components/ui/Button";
import { ListGroup } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { StatusPill } from "../../components/ui/StatusPill";
import { Text } from "../../components/ui/Text";
import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { useUniCourses } from "../../hooks/useUni";
import { useUniActions } from "../../hooks/useUniActions";
import { formatClock, formatDayLabel } from "../../utils/todoDates";
import { countdownLabel, iliasUrl } from "../../utils/uni";
import { kindsLine } from "../../utils/uniCourses";
import { deadlinesOfCourse } from "../../utils/uniDeadlines";
import { openInAppBrowser } from "../../utils/news";

type UniCourseScreenProps = {
  navigation: { goBack(): void; navigate(route: "UniAssign"): void };
  route: { params: { courseId: string } };
};

/** One course: name, abbreviation and color, the weekly dates, the exam, the submissions and the ILIAS objects. */
export function UniCourseScreen({ navigation, route }: UniCourseScreenProps) {
  const courses = useUniCourses();
  const todos = useTodos();
  const todoActions = useTodoActions();
  const { updateCourse } = useUniActions();
  const [creating, setCreating] = useState(false);

  if (courses.isPending) return <StateView title="Fach wird geladen" type="loading" />;
  if (courses.isError) return <StateView actionLabel="Erneut versuchen" message={courses.error.message} onAction={() => void courses.refetch()} title="Fach konnte nicht geladen werden" type="error" />;

  const course = courses.data.find((entry) => entry.id === route.params.courseId);
  if (!course) {
    return (
      <Screen>
        <ScreenHeader onBack={navigation.goBack} title="Fach" />
        <StateView message="Dieses Fach gibt es nicht mehr." title="Fach nicht gefunden" />
      </Screen>
    );
  }

  const now = new Date();
  const { done, open } = deadlinesOfCourse(todos.data ?? [], course.id);
  const save = (changes: UpdateUniCourseInput) => updateCourse.mutate({ id: course.id, ...changes });

  return (
    <Screen onRefresh={() => Promise.all([courses.refetch(), todos.refetch()])}>
      <ScreenHeader onBack={navigation.goBack} title="Fach" />

      <View className="flex-row items-center gap-3.5 px-1">
        <UniCourseTile abbreviation={course.abbreviation} color={course.color} size={56} />
        <View className="min-w-0 flex-1">
          <Text variant="h3">{course.title}</Text>
          <Text tone="muted" variant="bodyS">
            {kindsLine(course)}
          </Text>
        </View>
      </View>

      <UniCourseForm course={course} key={course.abbreviation} onChange={save} />

      {course.slots.length ? (
        <View className="gap-2">
          <Text className="px-1" tone="muted" variant="labelS">
            Termine aus C@MPUS
          </Text>
          <UniSlotList slots={course.slots} />
        </View>
      ) : null}

      {course.exam ? (
        <View className="gap-2">
          <Text className="px-1" tone="muted" variant="labelS">
            Prüfung
          </Text>
          <ListGroup>
            <View className="min-h-14 flex-row items-center gap-3 px-4 py-3">
              <View className="min-w-0 flex-1">
                <Text tabular variant="h6">{`${formatDayLabel(course.exam.startAt)}, ${formatClock(course.exam.startAt)}`}</Text>
                {course.exam.location ? (
                  <Text tone="muted" variant="bodyS">
                    {course.exam.location}
                  </Text>
                ) : null}
              </View>
              <StatusPill label={countdownLabel(course.exam.startAt, now)} tone="accent" />
            </View>
          </ListGroup>
        </View>
      ) : null}

      <UniCourseDeadlines
        done={done}
        noDeadlines={course.noDeadlines}
        noneFromIlias={course.deadlineCount === 0}
        now={now}
        onNoDeadlines={(noDeadlines) => save({ noDeadlines })}
        onToggle={todoActions.toggle}
        open={open}
      />

      {course.iliasObjects.length ? <UniCourseIlias objects={course.iliasObjects} onOpen={(objectKey) => void openInAppBrowser(iliasUrl(objectKey))} /> : null}

      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button block onPress={() => setCreating(true)} variant="secondary">
            Abgabe anlegen
          </Button>
        </View>
        <View className="flex-1">
          <Button block onPress={() => navigation.navigate("UniAssign")} variant="outline">
            ILIAS zuordnen
          </Button>
        </View>
      </View>

      {creating ? <UniCreateDeadline course={course} courses={[course]} onClose={() => setCreating(false)} /> : null}
    </Screen>
  );
}
