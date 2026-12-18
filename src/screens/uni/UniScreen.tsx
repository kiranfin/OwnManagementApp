import { useState } from "react";
import { Screen } from "../../components/layout/Screen";
import { UniCourseCreate } from "../../components/uni/UniCourseCreate";
import { UniCreateDeadline } from "../../components/uni/UniCreateDeadline";
import { UniDeadlineList } from "../../components/uni/UniDeadlineList";
import { UniExamCreate } from "../../components/uni/UniExamCreate";
import { UniExamEditor } from "../../components/uni/UniExamEditor";
import { UniExamList } from "../../components/uni/UniExamList";
import { UniOpenBanner } from "../../components/uni/UniOpenBanner";
import { UniSubjectList } from "../../components/uni/UniSubjectList";
import { UniTodoEditor } from "../../components/uni/UniTodoEditor";
import { UniWeekList } from "../../components/uni/UniWeekList";
import { GraduationCap, RefreshCw, SlidersHorizontal } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { useUniCourses, useUniEvents, useUniFeeds, useUniLinks } from "../../hooks/useUni";
import { useUniActions } from "../../hooks/useUniActions";
import { UniCourse } from "../../types";
import { addDays } from "../../utils/todoDates";
import { groupLinks, startOfWeek } from "../../utils/uni";
import { deadlinesOfWeek, isUniDeadline } from "../../utils/uniDeadlines";
import { semesterLabel, standLabel } from "../../utils/uniEvents";
import { useRememberedState } from "../../hooks/useRememberedState";

type Tab = "deadlines" | "exams" | "subjects" | "week";

const TABS: { label: string; value: Tab }[] = [
  { label: "Woche", value: "week" },
  { label: "Fristen", value: "deadlines" },
  { label: "Prüfungen", value: "exams" },
  { label: "Fächer", value: "subjects" }
];

type UniScreenProps = {
  navigation: { goBack(): void; navigate(route: "UniAssign" | "UniSettings"): void; navigate(route: "UniCourse", params: { courseId: string }): void };
};

/**
 * The Uni page: the week, the submissions, the exams and the courses, each as a tab. Without a calendar link it
 * points at the setup instead.
 */
export function UniScreen({ navigation }: UniScreenProps) {
  const [tab, setTab] = useRememberedState<Tab>("uni.tab", "week");
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  // `null` = closed, `{ course: null }` = ask for the course first.
  const [creating, setCreating] = useState<{ course: UniCourse | null } | null>(null);
  const [addingCourse, setAddingCourse] = useState(false);
  const [editingTodo, setEditingTodo] = useState<string | null>(null);
  const [editingExam, setEditingExam] = useState<UniCourse | null>(null);
  const [addingExam, setAddingExam] = useState(false);
  const feeds = useUniFeeds();
  const courses = useUniCourses();
  const events = useUniEvents(weekStart);
  const links = useUniLinks();
  const todos = useTodos();
  const todoActions = useTodoActions();
  const { syncNow, updateCourse, updateEvent } = useUniActions();

  if (feeds.isPending || courses.isPending) return <StateView title="Uni wird geladen" type="loading" />;
  // The error page is only for a screen without data, a failed refresh keeps the cached data and shows `StaleNotice`.
  if (!feeds.data || !courses.data) {
    const error = feeds.error ?? courses.error;
    return <StateView actionLabel="Erneut versuchen" message={error?.message} onAction={() => void Promise.all([feeds.refetch(), courses.refetch()])} title="Uni konnte nicht geladen werden" type="error" />;
  }

  const now = new Date();
  const active = courses.data.filter((course) => !course.archived);
  const byId = new Map(courses.data.map((course) => [course.id, course]));
  const deadlines = (todos.data ?? []).filter(isUniDeadline);
  const open = links.data ? groupLinks(links.data).open.length : 0;
  const failedQuery = [feeds, courses].find((query) => query.isError);
  const refresh = () => Promise.all([feeds.refetch(), courses.refetch(), events.refetch(), links.refetch(), todos.refetch()]);

  if (feeds.data.length === 0) {
    return (
      <Screen>
        <ScreenHeader onBack={navigation.goBack} title="Uni" />
        <StateView actionLabel="Uni einrichten" icon={GraduationCap} message="Verbinde deinen C@MPUS und ILIAS Kalender, dann kommen Stundenplan, Prüfungen und Abgaben von selbst." onAction={() => navigation.navigate("UniSettings")} title="Dein Semester ist noch leer" />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={refresh}>
      <ScreenHeader
        actions={
          <>
            <IconButton accessibilityLabel="Jetzt synchronisieren" active={syncNow.isPending} icon={RefreshCw} onPress={() => syncNow.mutate()} tone="plain" />
            <IconButton accessibilityLabel="Uni Einstellungen" icon={SlidersHorizontal} onPress={() => navigation.navigate("UniSettings")} tone="plain" />
          </>
        }
        onBack={navigation.goBack}
        subtitle={`${semesterLabel(now)}, ${standLabel(feeds.data, now)}`}
        title="Uni"
      />
      {failedQuery ? <StaleNotice query={failedQuery} /> : null}

      {open > 0 ? <UniOpenBanner count={open} onAssign={() => navigation.navigate("UniAssign")} /> : null}

      <Segmented dense onChange={setTab} options={TABS} value={tab} />

      {tab === "week" ? (
        events.isError ? (
          <StateView actionLabel="Erneut versuchen" message={events.error.message} onAction={() => void events.refetch()} title="Woche konnte nicht geladen werden" type="empty" />
        ) : (
          <UniWeekList
            courses={byId}
            deadlines={deadlinesOfWeek(deadlines, weekStart)}
            events={events.data?.events ?? []}
            now={now}
            onOpenDeadline={(todo) => setEditingTodo(todo.id)}
            onShift={(weeks) => setWeekStart((current) => addDays(current, weeks * 7))}
            pending={events.isPlaceholderData}
            weekStart={weekStart}
          />
        )
      ) : null}

      {tab === "deadlines" ? <UniDeadlineList courses={byId} now={now} onCreate={() => setCreating({ course: null })} onOpen={(todo) => setEditingTodo(todo.id)} onToggle={todoActions.toggle} todos={deadlines} /> : null}

      {tab === "exams" ? (
        <UniExamList
          candidates={events.data?.examCandidates ?? []}
          courses={courses.data}
          now={now}
          onAdd={() => setAddingExam(true)}
          onDismiss={(event) => updateEvent.mutate({ dismissed: true, id: event.id })}
          onOpenExam={setEditingExam}
          onPromote={(event) => updateEvent.mutate({ id: event.id, kind: "EXAM" })}
        />
      ) : null}

      {tab === "subjects" ? (
        <UniSubjectList
          courses={active}
          onAdd={() => setAddingCourse(true)}
          onCreateDeadline={(course) => setCreating({ course })}
          onNoDeadlines={(course) => updateCourse.mutate({ id: course.id, noDeadlines: true })}
          onOpen={(course) => navigation.navigate("UniCourse", { courseId: course.id })}
        />
      ) : null}

      {creating ? <UniCreateDeadline course={creating.course} courses={active} onClose={() => setCreating(null)} /> : null}
      {addingCourse ? (
        <UniCourseCreate
          onClose={() => setAddingCourse(false)}
          onCreated={(course) => {
            setAddingCourse(false);
            navigation.navigate("UniCourse", { courseId: course.id });
          }}
        />
      ) : null}
      {addingExam ? <UniExamCreate course={null} courses={active} onClose={() => setAddingExam(false)} /> : null}
      {editingExam ? <UniExamEditor course={editingExam} onClose={() => setEditingExam(null)} /> : null}
      <UniTodoEditor onClose={() => setEditingTodo(null)} todoId={editingTodo} />
    </Screen>
  );
}
