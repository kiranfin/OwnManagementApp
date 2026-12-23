import { useState } from "react";
import { Screen } from "../../components/layout/Screen";
import { LectureLinkBanner } from "../../components/lectures/LectureLinkBanner";
import { LectureSubjectLink } from "../../components/lectures/LectureSubjectLink";
import { BookOpen } from "../../components/ui/icons";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useLectures } from "../../hooks/useLectures";
import { useLecturesActions } from "../../hooks/useLecturesActions";
import { syncedLabel } from "../../utils/lectureLabels";

type LecturesLinkScreenProps = {
  navigation: {
    goBack(): void;
    navigate(route: "LecturesConnect"): void;
    navigate(route: "LecturesDates", params: { subjectId: string }): void;
  };
};

/** "Fächer verknüpfen": which course of Uni every subject of Study belongs to, and whether it is listed by week. */
export function LecturesLinkScreen({ navigation }: LecturesLinkScreenProps) {
  const lectures = useLectures();
  const { updateSubject } = useLecturesActions();
  const [openId, setOpenId] = useState<string | null>(null);
  const view = lectures.data;

  if (lectures.isPending) return <StateView title="Vorlesungen werden geladen" type="loading" />;
  if (!view) {
    return <StateView actionLabel="Erneut versuchen" message={lectures.error?.message} onAction={() => void lectures.refetch()} title="Vorlesungen konnten nicht geladen werden" type="error" />;
  }

  const { connection, courses, subjects } = view;
  const unlinked = subjects.filter((subject) => subject.needsLink).length;

  return (
    <Screen>
      <ScreenHeader
        onBack={navigation.goBack}
        subtitle={connection ? `KiranfinStudy verbunden, ${syncedLabel(connection.lastSuccessAt, new Date())}` : "Noch nicht verbunden"}
        title="Fächer verknüpfen"
      />
      <StaleNotice query={lectures} />
      {unlinked > 0 ? <LectureLinkBanner count={unlinked} /> : null}

      {subjects.length > 0 ? (
        <ListGroup>
          {subjects.map((subject) => (
            <LectureSubjectLink
              courses={courses}
              expanded={openId === subject.id}
              key={subject.id}
              onCourse={(courseId) => updateSubject.mutate({ courseId, id: subject.id })}
              onDates={() => navigation.navigate("LecturesDates", { subjectId: subject.id })}
              onMode={(mode) => updateSubject.mutate({ id: subject.id, mode })}
              onToggle={() => setOpenId((current) => (current === subject.id ? null : subject.id))}
              subject={subject}
            />
          ))}
        </ListGroup>
      ) : (
        <StateView icon={BookOpen} message="Sobald KiranfinStudy Fächer meldet, stehen sie hier." title="Keine Fächer" />
      )}

      <Text className="px-1" tone="muted" variant="bodyS">
        Fächer mit gleichem Namen verknüpft die App selbst. „Ohne Woche“ passt, wenn Kapitel nicht zu einzelnen Terminen gehören.
      </Text>

      <ListGroup>
        <ListRow chevron onPress={() => navigation.navigate("LecturesConnect")} subtitle={connection?.host ?? "Noch nicht verbunden"} title="Verbindung zu KiranfinStudy" />
      </ListGroup>
    </Screen>
  );
}
