import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { DesktopWeeks } from "../../components/lectures/desktop/DesktopWeeks";
import { LectureConnectForm } from "../../components/lectures/LectureConnectForm";
import { LectureConnectIntro } from "../../components/lectures/LectureConnectIntro";
import { LectureLinkBanner } from "../../components/lectures/LectureLinkBanner";
import { NoDates } from "../../components/lectures/LectureOverview";
import { LectureStudyNotice } from "../../components/lectures/LectureStudyNotice";
import { LectureUndatedList } from "../../components/lectures/LectureUndatedList";
import { Button } from "../../components/ui/Button";
import { BookOpen, ExternalLink, SlidersHorizontal } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { NoticePanel } from "../../components/ui/NoticePanel";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { openStudy } from "../../hooks/useLecturesSync";
import { syncedLabel } from "../../utils/lectureLabels";
import { subjectPath, undatedSubjects } from "../../utils/lectures";
import { semesterLabel } from "../../utils/uniEvents";
import { useLecturesScreen } from "./useLecturesScreen";

const PAGE_WIDTH = 1100;

type LecturesScreenProps = {
  navigation: { navigate(route: "LecturesConnect" | "LecturesLink" | "UniSettings"): void };
};

/** Vorlesungen in the Windows app: the semester as a wide strip, the lectures of one week below it. */
export function LecturesScreen({ navigation }: LecturesScreenProps) {
  const { lectures, refresh, sync, view } = useLecturesScreen();

  if (lectures.isPending) return <StateView title="Vorlesungen werden geladen" type="loading" />;
  if (!view) {
    return <StateView actionLabel="Erneut versuchen" message={lectures.error?.message} onAction={() => void lectures.refetch()} title="Vorlesungen konnten nicht geladen werden" type="error" />;
  }

  const now = new Date();
  const { connection, subjects } = view;

  if (!connection) {
    return (
      <Screen>
        <PageHeader subtitle="Noch nicht verbunden" title="Vorlesungen" />
        <LectureConnectIntro />
        <LectureConnectForm />
      </Screen>
    );
  }

  const offline = connection.lastError?.code === "unreachable";
  const unlinked = subjects.filter((subject) => subject.needsLink).length;
  const dated = subjects.some((subject) => subject.slots.length > 0);

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={refresh}>
      <PageHeader
        actions={
          <>
            <Button icon={ExternalLink} onPress={() => void openStudy("")} size="sm" variant="secondary">
              KiranfinStudy öffnen
            </Button>
            <IconButton accessibilityLabel="Vorlesungen Einstellungen" icon={SlidersHorizontal} onPress={() => navigation.navigate("LecturesLink")} size={18} tone="plain" />
          </>
        }
        subtitle={`${semesterLabel(now)}, ${offline ? "offline" : syncedLabel(connection.lastSuccessAt, now)}`}
        title="Vorlesungen"
      />
      <StaleNotice query={lectures} />
      <LectureStudyNotice connection={connection} onReconnect={() => navigation.navigate("LecturesConnect")} onRetry={() => sync.mutate()} retrying={sync.isPending} />
      {unlinked > 0 ? <LectureLinkBanner count={unlinked} onLink={() => navigation.navigate("LecturesLink")} /> : null}

      {!connection.hasProgress ? (
        // Without a reading state every lecture would count as open, so there is no number at all.
        <NoticePanel actionLabel="KiranfinStudy öffnen" icon={BookOpen} message="KiranfinStudy hat noch keinen Lesestand gesendet. Öffne die App einmal." onAction={() => void openStudy("")} title="Noch kein Lesestand" />
      ) : subjects.length === 0 ? (
        <StateView icon={BookOpen} message="In KiranfinStudy gibt es noch keine Fächer." title="Noch keine Vorlesungen" />
      ) : dated ? (
        <DesktopWeeks now={now} subjects={subjects} />
      ) : (
        <>
          <NoDates onUniSettings={() => navigation.navigate("UniSettings")} />
          <LectureUndatedList now={now} onOpen={({ subject }) => void openStudy(subjectPath(subject.remoteId))} subjects={undatedSubjects(subjects)} />
        </>
      )}
    </Screen>
  );
}
