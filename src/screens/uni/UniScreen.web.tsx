import { useState } from "react";
import { View } from "react-native";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { ChevronLeft, ChevronRight, GraduationCap, Plus, RefreshCw, SlidersHorizontal } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { tagInk } from "../../components/ui/tagInk";
import { Text } from "../../components/ui/Text";
import { DesktopCourseCard } from "../../components/uni/desktop/DesktopCourseCard";
import { DesktopTimetable } from "../../components/uni/desktop/DesktopTimetable";
import { UniDeadlineList } from "../../components/uni/UniDeadlineList";
import { UniExamList } from "../../components/uni/UniExamList";
import { UniOpenBanner } from "../../components/uni/UniOpenBanner";
import { UniSheets } from "../../components/uni/UniSheets";
import { useTokens } from "../../theme/useTokens";
import { startOfWeek } from "../../utils/uni";
import { deadlinesOfWeek } from "../../utils/uniDeadlines";
import { semesterLabel, standLabel, weekLabel } from "../../utils/uniEvents";
import { useUniScreen } from "./useUniScreen";

const PAGE_WIDTH = 1280;
// The side column goes under the timetable when the page gets narrow.
const COLUMNS = { alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 16 } as const;
const MAIN = { flex: "999 1 560px", minWidth: 0 } as const;
const SIDE = { display: "flex", flex: "1 1 320px", flexDirection: "column", gap: 16, minWidth: 0 } as const;

type UniScreenProps = {
  navigation: { navigate(route: "UniAssign" | "UniSettings"): void; navigate(route: "UniCourse", params: { courseId: string }): void };
};

/** Uni in the Windows app: the week as a timetable, the submissions and exams beside it. */
export function UniScreen({ navigation }: UniScreenProps) {
  const tokens = useTokens();
  const screen = useUniScreen();
  const { active, byId, courses, deadlines, events, failedQuery, feeds, open, refresh, setAddingCourse, setAddingExam, setCreating, setEditingExam, setEditingTodo, setWeekStart, shiftWeek, syncNow, todoActions, updateCourse, updateEvent, weekStart } = screen;
  const [pickedId, setPickedId] = useState<string | null>(null);

  if (feeds.isPending || courses.isPending) return <StateView title="Uni wird geladen" type="loading" />;
  if (!feeds.data || !courses.data) {
    const error = feeds.error ?? courses.error;
    return <StateView actionLabel="Erneut versuchen" message={error?.message} onAction={() => void Promise.all([feeds.refetch(), courses.refetch()])} title="Uni konnte nicht geladen werden" type="error" />;
  }

  if (feeds.data.length === 0) {
    return (
      <Screen>
        <PageHeader title="Uni" />
        <StateView actionLabel="Uni einrichten" icon={GraduationCap} message="Verbinde deinen C@MPUS und ILIAS Kalender, dann kommen Stundenplan, Prüfungen und Abgaben von selbst." onAction={() => navigation.navigate("UniSettings")} title="Dein Semester ist noch leer" />
      </Screen>
    );
  }

  const now = new Date();
  const picked = active.find((course) => course.id === pickedId) ?? null;
  const toggleCourse = (courseId: string) => setPickedId((current) => (current === courseId ? null : courseId));

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={refresh}>
      <PageHeader
        actions={
          <>
            <IconButton accessibilityLabel="Vorige Woche" icon={ChevronLeft} onPress={() => shiftWeek(-1)} size={18} tone="plain" />
            <Text tabular variant="label">
              {weekLabel(weekStart)}
            </Text>
            <IconButton accessibilityLabel="Nächste Woche" icon={ChevronRight} onPress={() => shiftWeek(1)} size={18} tone="plain" />
            <Button onPress={() => setWeekStart(startOfWeek(new Date()))} size="sm" variant="secondary">
              Heute
            </Button>
            <Button icon={Plus} onPress={() => setCreating({ course: null })} size="sm">
              Abgabe
            </Button>
            <IconButton accessibilityLabel="Jetzt synchronisieren" active={syncNow.isPending} icon={RefreshCw} onPress={() => syncNow.mutate()} size={18} tone="plain" />
            <IconButton accessibilityLabel="Uni Einstellungen" icon={SlidersHorizontal} onPress={() => navigation.navigate("UniSettings")} size={18} tone="plain" />
          </>
        }
        subtitle={`${semesterLabel(now)}, ${standLabel(feeds.data, now)}`}
        title="Uni"
      />
      {failedQuery ? <StaleNotice query={failedQuery} /> : null}
      {open > 0 ? <UniOpenBanner count={open} onAssign={() => navigation.navigate("UniAssign")} /> : null}

      <ChipRow>
        {active.map((course) => (
          <Chip
            active={course.id === pickedId}
            dotColor={tagInk(tokens, course.color)}
            key={course.id}
            label={course.abbreviation}
            onPress={() => toggleCourse(course.id)}
          />
        ))}
        <Chip icon={Plus} label="Fach" onPress={() => setAddingCourse(true)} />
      </ChipRow>

      <div style={COLUMNS}>
        <div style={MAIN}>
          {events.isError ? (
            <StateView actionLabel="Erneut versuchen" message={events.error.message} onAction={() => void events.refetch()} title="Woche konnte nicht geladen werden" type="empty" />
          ) : (
            <View className={events.isPlaceholderData ? "opacity-55" : ""}>
              <DesktopTimetable
                courses={byId}
                deadlines={deadlinesOfWeek(deadlines, weekStart)}
                events={events.data?.events ?? []}
                now={now}
                onOpenDeadline={(todo) => setEditingTodo(todo.id)}
                onPickCourse={toggleCourse}
                pickedCourseId={pickedId}
                weekStart={weekStart}
              />
            </View>
          )}
        </div>

        <div style={SIDE}>
          {picked ? (
            <DesktopCourseCard
              course={picked}
              onClose={() => setPickedId(null)}
              onCreateDeadline={(course) => setCreating({ course })}
              onNoDeadlines={(course) => updateCourse.mutate({ id: course.id, noDeadlines: true })}
              onOpen={(course) => navigation.navigate("UniCourse", { courseId: course.id })}
            />
          ) : null}
          <View className="gap-2">
            <Text accessibilityRole="header" variant="h6">
              Fristen
            </Text>
            <UniDeadlineList courses={byId} now={now} onCreate={() => setCreating({ course: null })} onOpen={(todo) => setEditingTodo(todo.id)} onToggle={todoActions.toggle} todos={deadlines} />
          </View>
          <View className="gap-2">
            <Text accessibilityRole="header" variant="h6">
              Prüfungen
            </Text>
            <UniExamList
              candidates={events.data?.examCandidates ?? []}
              courses={courses.data}
              now={now}
              onAdd={() => setAddingExam(true)}
              onDismiss={(event) => updateEvent.mutate({ dismissed: true, id: event.id })}
              onOpenExam={setEditingExam}
              onPromote={(event) => updateEvent.mutate({ id: event.id, kind: "EXAM" })}
            />
          </View>
        </div>
      </div>

      <UniSheets onCourseCreated={(courseId) => navigation.navigate("UniCourse", { courseId })} screen={screen} />
    </Screen>
  );
}
